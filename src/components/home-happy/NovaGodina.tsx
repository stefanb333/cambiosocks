import Image from 'next/image'
import Link from 'next/link'
import type { HomePage, Media } from '@/payload-types'
import { mediaSrc } from '@/lib/media'
import { HappyButton } from './HappyButton'
import { NyRotator } from './NyRotator'

/**
 * Praznične sekcije početne (kao na originalu), svi tekstovi i slike iz CMS-a (Početna stranica):
 * - "Dve slike": leva slika i desne slike koje se smenjuju (interval iz CMS-a), natpis ispod svake;
 * - "Kartice poklona": naslov i kartice sa slikom i tekstom ispod;
 * - "Traka sa panelom": slika levo, panel u izabranoj boji sa naslovom, tekstom i dugmetom, talasasta ivica.
 * Sekcija se ne prikazuje kada je isključena ili nema slike.
 */

const asMedia = (m: unknown): Media | null =>
  m && typeof m === 'object' && 'url' in m ? (m as Media) : null
const src = (m: Media | null) => (m?.url ? mediaSrc(m.url) : null)

export function NyShowcase({ data }: { data: HomePage['showcase'] }) {
  if (!data || data.enabled === false) return null
  const left = data.left
  const leftImg = asMedia(left?.image)
  const slides = (data.right?.slides ?? [])
    .map((s) => asMedia(s.image))
    .filter((m): m is Media => Boolean(m?.url))
    .map((m) => ({ src: mediaSrc(m.url)!, alt: m.alt ?? '' }))
  if (!leftImg?.url && !slides.length) return null
  const leftHref = left?.link || '/kolekcije/sve'
  const rightHref = data.right?.link || '/kolekcije/sve'

  return (
    <section className="hh-ny-hero" aria-label={left?.title || data.right?.title || 'Izdvojeno'}>
      {leftImg?.url ? (
        <Link href={leftHref} className="hh-ny-hero__item">
          <span className="hh-ny-hero__media">
            <Image
              src={src(leftImg)!}
              alt={leftImg.alt ?? ''}
              fill
              sizes="(min-width: 960px) 50vw, 100vw"
            />
          </span>
          {left?.title || left?.text ? (
            <span className="hh-ny-cap">
              {left.title ? <span className="hh-ny-cap__title">{left.title}</span> : null}
              {left.text ? <span className="hh-ny-cap__text">{left.text}</span> : null}
            </span>
          ) : null}
        </Link>
      ) : null}
      {slides.length ? (
        <div className="hh-ny-hero__item">
          <NyRotator
            slides={slides}
            href={rightHref}
            label={data.right?.title || 'Pogledaj'}
            interval={Math.max(2, Number(data.right?.interval) || 5) * 1000}
          />
          {data.right?.title || data.right?.text ? (
            <Link href={rightHref} className="hh-ny-cap">
              {data.right.title ? (
                <span className="hh-ny-cap__title">{data.right.title}</span>
              ) : null}
              {data.right.text ? <span className="hh-ny-cap__text">{data.right.text}</span> : null}
            </Link>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

export function NyCards({ data }: { data: HomePage['giftCards'] }) {
  const items = data?.items ?? []
  if (!data || data.enabled === false || !items.length) return null
  return (
    <section
      className="hh-ny-cards"
      aria-labelledby={data.heading ? 'hh-ny-cards-title' : undefined}
    >
      {data.heading ? (
        <h2 id="hh-ny-cards-title" className="hh-h5 hh-ny-cards__title">
          {data.heading}
        </h2>
      ) : null}
      <ul>
        {items.map((c, i) => {
          const img = asMedia(c.image)
          return (
            <li key={c.id ?? i}>
              <Link href={c.link || '/kolekcije/sve'} className="hh-ny-card">
                <span className="hh-ny-card__media">
                  {img?.url ? (
                    <Image
                      src={src(img)!}
                      alt={img.alt ?? ''}
                      fill
                      sizes="(min-width: 960px) 33vw, 100vw"
                    />
                  ) : null}
                </span>
                <span className="hh-ny-cap">
                  <span className="hh-ny-cap__title">{c.title}</span>
                  {c.text ? <span className="hh-ny-cap__text">{c.text}</span> : null}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Boja iz CMS-a (heks); neispravna ili prazna vrednost -> zamenska */
export const safeColor = (c?: string | null, fallback = '#1d5c3f') =>
  c && /^#[0-9a-f]{3,8}$/i.test(c.trim()) ? c.trim() : fallback

export function NyBand({ data }: { data: HomePage['promoBand'] }) {
  const img = asMedia(data?.image)
  if (!data || data.enabled === false || !img?.url || !data.title) return null
  const href = data.ctaLink || '/kolekcije/sve'
  return (
    <section
      className="hh-ny-band"
      aria-labelledby="hh-ny-band-title"
      style={{ '--ny-band': safeColor(data.color) } as React.CSSProperties}
    >
      <Link href={href} className="hh-ny-band__media" tabIndex={-1} aria-hidden>
        <Image src={src(img)!} alt="" fill sizes="(min-width: 960px) 50vw, 100vw" />
      </Link>
      <div className="hh-ny-band__panel">
        <h2 id="hh-ny-band-title" className="hh-h5 hh-ny-band__title">
          {data.title}
        </h2>
        {data.text ? <p className="hh-ny-band__text">{data.text}</p> : null}
        {data.ctaLabel ? (
          <HappyButton href={href} tone="white">
            {data.ctaLabel}
          </HappyButton>
        ) : null}
      </div>
    </section>
  )
}
