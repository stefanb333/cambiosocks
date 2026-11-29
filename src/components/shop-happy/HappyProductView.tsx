'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useCart } from '@/components/cart/CartProvider'
import type { ColorSibling, GalleryImage, PdpOption, PdpVariant } from '@/lib/catalog/product'
import { formatPrice } from '@/lib/money'
import { Stars, ocenaCount, recenzijaWord } from './Stars'

type Props = {
  title: string
  crumb: { label: string; href: string } | null
  description: string | null
  material: string | null
  care: string | null
  shipping: string | null
  code: string | null
  gallery: GalleryImage[]
  options: PdpOption[]
  variants: PdpVariant[]
  /** Isti model u drugim bojama kao posebni proizvodi (Grupa boja); sličice vode na te proizvode */
  colorSiblings?: ColorSibling[]
  currentSlug?: string
  /** Oznake iz tagova proizvoda (npr. termo, frotir), prikazuju se u opisu sa ikonom kao na originalu */
  features?: string[]
  /** Ocena (iz odobrenih recenzija ili polja rating/ratingCount); bez ocene nema reda sa zvezdicama */
  rating?: { value: number; count: number; fromReviews?: boolean } | null
  /** Sekcija recenzija (serverska komponenta), prikazuje se u desnoj koloni ispod harmonike */
  reviews?: React.ReactNode
}

// ?varijanta=ID se čita tek u pregledaču, pa stranica ostaje statična (ISR) za sve varijante.
const noopSubscribe = () => () => {}
const readUrlVariant = () =>
  Number(new URLSearchParams(window.location.search).get('varijanta')) || null

/**
 * Stranica proizvoda u rasporedu originala (/gl/product/...): galerija levo (60%, slike jedna ispod
 * druge sa tačkicama), siva kolona desno (40%): putanja, naziv, cena, oznake, boje, izbor veličine,
 * "Dodaj u korpu" i harmonika (opis, materijal, nega, dostava). Telefon: galerija sa prevlačenjem.
 * Logika izbora varijante i korpe je ista kao u ProductView.
 */
export function HappyProductView(props: Props) {
  const { options, variants } = props
  const cart = useCart()

  const sizeIdx = options.findIndex((o) => o.kind === 'size')
  const colorIdx = options.findIndex((o) => o.kind === 'color')

  const urlVariantId = useSyncExternalStore(noopSubscribe, readUrlVariant, () => null)
  const initial =
    variants.find((v) => v.id === urlVariantId) ??
    variants.find((v) => v.available) ??
    variants[0] ??
    null
  const [picked, setSelection] = useState<string[] | null>(null)
  // Veličina se bira izričito (kao na originalu: "Veličina" u padajućem meniju); ostale opcije
  // dolaze iz varijante iz adrese ili prve dostupne. Jedna veličina se bira sama.
  const onlySize = sizeIdx >= 0 && options[sizeIdx].values.length === 1
  const base = initial?.values ?? options.map((o) => o.values[0]?.value ?? '')
  const selection =
    picked ??
    (sizeIdx >= 0 && !onlySize && !urlVariantId
      ? base.map((v, i) => (i === sizeIdx ? '' : v))
      : base)
  const sizeChosen = sizeIdx < 0 || Boolean(selection[sizeIdx])
  const variant = useMemo(
    () =>
      sizeChosen
        ? (variants.find((v) => v.values.every((val, i) => val === selection[i])) ?? null)
        : null,
    [variants, selection, sizeChosen],
  )

  useEffect(() => {
    if (!variant || !picked) return
    const url = new URL(window.location.href)
    url.searchParams.set('varijanta', String(variant.id))
    window.history.replaceState(window.history.state, '', url)
  }, [variant, picked])

  const isAvailable = (optionIndex: number, value: string) =>
    variants.some(
      (v) =>
        v.available &&
        v.values[optionIndex] === value &&
        v.values.every((val, i) => i === optionIndex || !selection[i] || val === selection[i]),
    )

  const select = (optionIndex: number, value: string) => {
    const next = [...selection]
    next[optionIndex] = value
    setSelection(next)
  }

  const [status, setStatus] = useState('')
  const add = () => {
    if (!sizeChosen) {
      setStatus('Izaberite veličinu.')
      document.getElementById('hh-velicina')?.focus()
      return
    }
    if (!variant || !variant.available) {
      setStatus('Ova varijanta trenutno nije na stanju.')
      return
    }
    cart.add(variant.id, 1)
    // Kao na originalu: dodavanje samo uvećava broj u navbaru (nema bočne korpe).
    setStatus('Dodato u korpu.')
  }

  // Galerija: aktivna slika prema skrolu, tačkice vode na sliku.
  const trackRef = useRef<HTMLUListElement>(null)
  const infoRef = useRef<HTMLDivElement>(null)
  // Desktop: galerija i desna kolona se skroluju same; kada je oblast na kraju u smeru točkića,
  // točkić nastavlja da pomera stranicu (kao na originalu), jer pregledač to ne prenosi pouzdano.
  useEffect(() => {
    const els = [trackRef.current, infoRef.current].filter(Boolean) as HTMLElement[]
    const onWheel = (e: WheelEvent) => {
      if (!window.matchMedia('(min-width: 960px)').matches || e.ctrlKey) return
      const el = e.currentTarget as HTMLElement
      const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 1
      const atStart = el.scrollTop <= 0
      if ((e.deltaY > 0 && atEnd) || (e.deltaY < 0 && atStart)) window.scrollBy({ top: e.deltaY })
    }
    els.forEach((el) => el.addEventListener('wheel', onWheel, { passive: true }))
    return () => els.forEach((el) => el.removeEventListener('wheel', onWheel))
  }, [])
  // Galerija prikazuje samo slike izabrane boje (i zajedničke slike bez boje)
  const colorValue = colorIdx >= 0 ? selection[colorIdx] : null
  const shown = useMemo(() => {
    const own = props.gallery.filter((g) => !g.color || g.color === colorValue)
    return own.some((g) => g.color) ? own : props.gallery
  }, [props.gallery, colorValue])

  const [active, setActive] = useState(0)
  // Nova boja: galerija kreće od prve slike te boje
  useEffect(() => {
    const track = trackRef.current
    if (track) track.scrollTo({ top: 0, left: 0 })
  }, [colorValue])
  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index))
      },
      { root: track, threshold: 0.6 },
    )
    track.querySelectorAll('[data-index]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [shown])
  const scrollToImage = (i: number) => {
    const track = trackRef.current
    const el = track?.querySelector<HTMLElement>(`[data-index="${i}"]`)
    if (!track || !el) return
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth'
    // Desktop: galerija se skroluje sama (vertikalno), telefon: vodoravno prevlačenje.
    if (window.matchMedia('(min-width: 960px)').matches)
      track.scrollTo({ top: el.offsetTop, behavior })
    else track.scrollTo({ left: el.offsetLeft, behavior })
  }

  const minPrice = Math.min(...variants.map((v) => v.price))
  const price = variant?.price ?? minPrice
  const compareAt =
    variant?.compareAtPrice ?? variants.find((v) => v.price === minPrice)?.compareAtPrice ?? null
  const percent = compareAt ? Math.round((1 - price / compareAt) * 100) : 0
  const inStock = variant ? variant.available : variants.some((v) => v.available)

  return (
    <article className="hh-pdp">
      <div className="hh-pdp__spacer" aria-hidden />
      <section className="hh-pdp__gallery" aria-label="Slike proizvoda">
        <ul className="hh-pdp__track" ref={trackRef} data-lenis-prevent>
          {(shown.length ? shown : [null]).map((img, i) => (
            <li key={img?.id ?? 'empty'} className="hh-pdp__slide" data-index={i}>
              {img ? (
                <Image
                  src={img.src}
                  alt={img.alt || props.title}
                  fill
                  sizes="(min-width: 960px) 60vw, 100vw"
                  preload={i === 0}
                  fetchPriority={i === 0 ? 'high' : undefined}
                />
              ) : null}
            </li>
          ))}
        </ul>
        {shown.length > 1 ? (
          <div className="hh-pdp__dots-rail">
            <div className="hh-pdp__dots">
              {shown.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  aria-label={`Slika ${i + 1} od ${shown.length}`}
                  aria-current={i === active ? 'true' : undefined}
                  onClick={() => scrollToImage(i)}
                />
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <div className="hh-pdp__info" ref={infoRef} data-lenis-prevent>
        <header className="hh-pdp__head">
          {props.crumb ? (
            <p className="hh-pdp__crumb">
              <Link href="/kolekcije/sve">Svi proizvodi</Link> /{' '}
              <Link href={props.crumb.href}>{props.crumb.label}</Link>
            </p>
          ) : null}
          <h1 className="hh-pdp__title">{props.title}</h1>
          <p className="hh-pdp__price">
            {compareAt ? (
              <>
                <span className="visually-hidden">Cena sa popustom</span>
                <span className="is-sale">{formatPrice(price)}</span>
                <span className="visually-hidden">Stara cena</span>
                <s>{formatPrice(compareAt)}</s>
                <span className="hh-chip">-{percent}%</span>
              </>
            ) : (
              <span>{variant ? formatPrice(price) : `od ${formatPrice(minPrice)}`}</span>
            )}
          </p>
          <p className="hh-pdp__badges">
            <span className={inStock ? 'is-in' : 'is-out'}>
              {inStock ? 'Na stanju' : 'Rasprodato'}
            </span>
          </p>
          {props.rating && props.rating.count > 0 ? (
            <a href="#recenzije" className="hh-pdp__rate">
              <Stars value={props.rating.value} />
              <strong>{props.rating.value.toFixed(1)}</strong>
              <span>
                {props.rating.count}{' '}
                {props.rating.fromReviews
                  ? recenzijaWord(props.rating.count)
                  : ocenaCount(props.rating.count)}
              </span>
            </a>
          ) : null}
        </header>

        {/* Red od 44px kao "Size guide" na originalu */}
        <div className="hh-pdp__colors" aria-hidden />

        <div className="hh-pdp__buy">
          {sizeIdx >= 0 ? (
            <div className="hh-pdp__select">
              <label htmlFor="hh-velicina" className="visually-hidden">
                {options[sizeIdx].name}
              </label>
              <select
                id="hh-velicina"
                required
                value={selection[sizeIdx] ?? ''}
                onChange={(e) => select(sizeIdx, e.target.value)}
              >
                <option value="" disabled>
                  {options[sizeIdx].name}
                </option>
                {options[sizeIdx].values.map((v) => (
                  <option key={v.value} value={v.value} disabled={!isAvailable(sizeIdx, v.value)}>
                    {v.value}
                    {isAvailable(sizeIdx, v.value) ? '' : ' (rasprodato)'}
                  </option>
                ))}
              </select>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
                <path d="M3.5 6.5 9 12l5.5-5.5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </div>
          ) : null}
          <button type="button" className="hh-pdp__add" onClick={add} disabled={!inStock}>
            {inStock ? 'Dodaj u korpu' : 'Rasprodato'}
          </button>
          <p className="hh-pdp__status" role="status">
            {status}
          </p>
        </div>

        {colorIdx >= 0 && options[colorIdx].values.length ? (
          <div
            className="hh-pdp__cards"
            role="radiogroup"
            aria-label={`${options[colorIdx].name}${colorValue ? `: ${colorValue}` : ''}`}
          >
            {options[colorIdx].values.map((v) => {
              const withImage = variants.find((x) => x.values[colorIdx] === v.value && x.imageId)
              const img =
                props.gallery.find((g) => g.id === withImage?.imageId) ??
                props.gallery.find((g) => g.color === v.value)
              return (
                <button
                  key={v.value}
                  type="button"
                  role="radio"
                  aria-checked={colorValue === v.value}
                  className="hh-pdp__card"
                  disabled={!variants.some((x) => x.values[colorIdx] === v.value)}
                  onClick={() => select(colorIdx, v.value)}
                >
                  <span className="hh-pdp__card-img">
                    {img ? (
                      <Image src={img.src} alt="" fill sizes="64px" />
                    ) : (
                      <span
                        className="hh-pdp__card-dot"
                        style={{ background: v.swatch ?? undefined }}
                      />
                    )}
                  </span>
                  <span className="hh-pdp__card-name">{v.value}</span>
                </button>
              )
            })}
          </div>
        ) : null}

        {props.colorSiblings?.length ? (
          <nav className="hh-pdp__cards" aria-label="Druge boje">
            {props.colorSiblings.map((c) => {
              const current = c.slug === props.currentSlug
              return (
                <Link
                  key={c.slug}
                  href={`/proizvodi/${c.slug}`}
                  className="hh-pdp__card"
                  aria-current={current ? 'page' : undefined}
                >
                  <span className="hh-pdp__card-img">
                    {c.image ? <Image src={c.image.src} alt="" fill sizes="64px" /> : null}
                  </span>
                  <span className="hh-pdp__card-name">{c.label}</span>
                </Link>
              )
            })}
          </nav>
        ) : null}

        <div className="hh-pdp__acc">
          <details open>
            <summary>Opis proizvoda</summary>
            <div className="hh-pdp__acc-body">
              <p className="hh-pdp__desc">{props.description || 'Opis uskoro.'}</p>
              {props.features?.length ? (
                <ul className="hh-pdp__features">
                  {props.features.map((f) => (
                    <li key={f}>
                      <FeatureIcon />
                      {f}
                    </li>
                  ))}
                </ul>
              ) : null}
              {props.code ? <p className="hh-pdp__code">Šifra: {props.code}</p> : null}
            </div>
          </details>
          {props.material ? (
            <details>
              <summary>Materijal</summary>
              <div className="hh-pdp__acc-body">{props.material}</div>
            </details>
          ) : null}
          {props.care ? (
            <details>
              <summary>Nega</summary>
              <div className="hh-pdp__acc-body">{props.care}</div>
            </details>
          ) : null}
          {props.shipping ? (
            <details>
              <summary>Dostava i povrat</summary>
              <div className="hh-pdp__acc-body">{props.shipping}</div>
            </details>
          ) : null}
        </div>

        {props.reviews}
      </div>
    </article>
  )
}

/** Ikona uz oznaku u opisu (kao na originalu: obrisan krug sa čarapom) */
function FeatureIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 22 22"
      fill="none"
      aria-hidden
      className="hh-pdp__feature-icon"
    >
      <circle cx="11" cy="11" r="10.25" stroke="currentColor" strokeWidth="1.1" />
      <path
        d="M9 5.5v6.2c0 1-.6 1.6-1.6 2.1-1.3.6-1.2 2.7.4 2.7h4.6c.9 0 1.6-.7 1.6-1.6V5.5"
        stroke="currentColor"
        strokeWidth="1.1"
      />
      <path d="M9 8h5" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  )
}
