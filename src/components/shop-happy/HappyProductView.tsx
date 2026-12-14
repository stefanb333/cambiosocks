'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useCart } from '@/components/cart/CartProvider'
import { trackEcommerce } from '@/lib/analytics'
import type { ColorSibling, GalleryImage, PdpOption, PdpVariant } from '@/lib/catalog/product'
import { formatPrice } from '@/lib/money'
import { SizeSelect } from './SizeSelect'
import { Stars, ocenaCount, recenzijaWord } from './Stars'

type Props = {
  title: string
  crumb: { label: string; href: string } | null
  description: string | null
  material: string | null
  care: string | null
  shipping: string | null
  pack: string | null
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

  const item = (v: PdpVariant | null) => ({
    item_id: v?.sku || variants[0]?.sku || props.title,
    item_name: props.title,
    ...(v ? { item_variant: v.title } : {}),
    price: v?.price ?? variants[0]?.price ?? 0,
  })
  // Pregled proizvoda: jednom po proizvodu
  const viewed = useRef('')
  useEffect(() => {
    if (viewed.current === props.title) return
    viewed.current = props.title
    trackEcommerce('view_item', [item(variant)])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.title])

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
    trackEcommerce('add_to_cart', [{ ...item(variant), quantity: 1 }])
    // Kao na originalu: dodavanje samo uvećava broj u navbaru (nema bočne korpe).
    setStatus('Dodato u korpu.')
  }

  // Galerija: aktivna slika prema skrolu, tačkice vode na sliku.
  const trackRef = useRef<HTMLUListElement>(null)
  const infoRef = useRef<HTMLDivElement>(null)
  // Galerija prikazuje samo slike izabrane boje (i zajedničke slike bez boje)
  const colorValue = colorIdx >= 0 ? selection[colorIdx] : null
  const shown = useMemo(() => {
    const own = props.gallery.filter((g) => !g.color || g.color === colorValue)
    return own.some((g) => g.color) ? own : props.gallery
  }, [props.gallery, colorValue])

  const multi = shown.length > 1
  // Desktop sa više slika: ekran proizvoda stoji (sticky) dok stranica skroluje. Skrol stranice
  // prvo menja slike, zatim spušta desnu kolonu, pa se nastavlja dalje. Skroluje se samo stranica,
  // pa je skrol svuda gladak. Sa jednom slikom nema ovog efekta.
  const sceneRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const scene = sceneRef.current
    const track = trackRef.current
    const info = infoRef.current
    if (!multi || !scene || !track || !info) return
    const desktop = window.matchMedia('(min-width: 960px)')
    let galleryEnd = 0
    let expected = 0
    const start = () => scene.getBoundingClientRect().top + window.scrollY
    const sync = () => {
      if (!desktop.matches) return
      const done = Math.max(0, window.scrollY - start())
      track.scrollTop = Math.min(done, galleryEnd)
      info.scrollTop = Math.max(0, done - galleryEnd)
      expected = info.scrollTop
    }
    const measure = () => {
      if (!desktop.matches) {
        scene.style.height = ''
        return
      }
      galleryEnd = track.scrollHeight - track.clientHeight
      const infoEnd = info.scrollHeight - info.clientHeight
      scene.style.height = `${info.clientHeight + galleryEnd + infoEnd}px`
      window.__lenis?.resize()
      sync()
    }
    // Fokus tastaturom ili skok na element pomera desnu kolonu: stranica se poravnava sa njom
    const onInfoScroll = () => {
      if (!desktop.matches || Math.abs(info.scrollTop - expected) < 2) return
      window.scrollTo({ top: start() + galleryEnd + info.scrollTop })
    }
    const ro = new ResizeObserver(measure)
    ;[track, info, ...Array.from(info.children)].forEach((el) => ro.observe(el))
    window.addEventListener('scroll', sync, { passive: true })
    window.addEventListener('resize', measure)
    info.addEventListener('scroll', onInfoScroll, { passive: true })
    measure()
    return () => {
      ro.disconnect()
      window.removeEventListener('scroll', sync)
      window.removeEventListener('resize', measure)
      info.removeEventListener('scroll', onInfoScroll)
      scene.style.height = ''
    }
  }, [multi, shown])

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
    // Desktop: skroluje se stranica (kroz Lenis ako radi), telefon: vodoravno prevlačenje.
    if (window.matchMedia('(min-width: 960px)').matches) scrollPage(el.offsetTop, behavior)
    else track.scrollTo({ left: el.offsetLeft, behavior })
  }
  const scrollPage = (offset: number, behavior: ScrollBehavior) => {
    const scene = sceneRef.current
    if (!scene) return
    const top = scene.getBoundingClientRect().top + window.scrollY + offset
    if (window.__lenis) window.__lenis.scrollTo(top)
    else window.scrollTo({ top, behavior })
  }
  // Zvezdice vode na recenzije; u zakačenom prikazu to je pomeraj stranice, ne desne kolone
  const toReviews = (e: React.MouseEvent) => {
    const info = infoRef.current
    const track = trackRef.current
    const target = document.getElementById('recenzije')
    if (!multi || !info || !track || !target) return
    if (!window.matchMedia('(min-width: 960px)').matches) return
    e.preventDefault()
    e.stopPropagation()
    const inInfo =
      target.getBoundingClientRect().top - info.getBoundingClientRect().top + info.scrollTop
    scrollPage(track.scrollHeight - track.clientHeight + Math.max(0, inInfo - 80), 'smooth')
  }

  const minPrice = Math.min(...variants.map((v) => v.price))
  const price = variant?.price ?? minPrice
  const compareAt =
    variant?.compareAtPrice ?? variants.find((v) => v.price === minPrice)?.compareAtPrice ?? null
  const percent = compareAt ? Math.round((1 - price / compareAt) * 100) : 0
  const code = (variant ?? variants[0])?.sku
  const inStock = variant ? variant.available : variants.some((v) => v.available)

  return (
    <div className={multi ? 'hh-pdp-scene' : undefined} ref={sceneRef}>
      <article className={multi ? 'hh-pdp hh-pdp--multi' : 'hh-pdp'}>
        <div className="hh-pdp__spacer" aria-hidden />
        <section className="hh-pdp__gallery" aria-label="Slike proizvoda">
          <ul className="hh-pdp__track" ref={trackRef}>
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

        <div className="hh-pdp__info" ref={infoRef}>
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
                // "od" samo kada varijante imaju različite cene
                <span>
                  {variant || variants.every((v) => v.price === minPrice)
                    ? formatPrice(price)
                    : `od ${formatPrice(minPrice)}`}
                </span>
              )}
            </p>
            {props.pack ? <p className="hh-pdp__pack">{props.pack}</p> : null}
            <p className="hh-pdp__badges">
              <span className={inStock ? 'is-in' : 'is-out'}>
                {inStock ? 'Na stanju' : 'Rasprodato'}
              </span>
            </p>
            {props.rating && props.rating.count > 0 ? (
              <a href="#recenzije" className="hh-pdp__rate" onClick={toReviews}>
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
              <>
                <Link href="/blog/tabela-velicina-carapa" className="hh-pdp__guide">
                  Tabela veličina
                </Link>
                <SizeSelect
                  id="hh-velicina"
                  label={options[sizeIdx].name}
                  value={selection[sizeIdx] ?? ''}
                  options={options[sizeIdx].values.map((v) => ({
                    value: v.value,
                    disabled: !isAvailable(sizeIdx, v.value),
                  }))}
                  onChange={(value) => select(sizeIdx, value)}
                />
              </>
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
                    aria-label={v.value}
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
                    aria-label={c.label}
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
                {code ? <p className="hh-pdp__code">Šifra: {code}</p> : null}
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
                <div className="hh-pdp__acc-body">
                  {props.shipping}{' '}
                  <Link href="/uslovi-koriscenja#povrat-robe">Uslovi povrata robe</Link>
                </div>
              </details>
            ) : null}
          </div>

          {props.reviews}
        </div>
      </article>
    </div>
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
