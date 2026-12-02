import Link from 'next/link'
import { CmsImage } from '@/components/ui/CmsImage'
import type { HomePage, Media } from '@/payload-types'
import { safeColor } from './NovaGodina'

/**
 * Sekcija ispod prosečne ocene, po uzoru na "Happiness in Every Pair" sa www.happysocks.com/gl/:
 * red kartica (slika na beloj podlozi i naziv), pa traka u boji sa linkom ka kolekciji. Kartica sa
 * drugom slikom smenjuje te dve slike. Sve se uređuje u CMS-u (Početna > Sreća u svakom paru).
 */
const asMedia = (m: unknown): Media | null =>
  m && typeof m === 'object' && 'url' in m ? (m as Media) : null

function TileImage({ media, className }: { media: Media; className?: string }) {
  return (
    <CmsImage
      media={media}
      alt=""
      fill
      sizes="(min-width: 1200px) 13vw, (min-width: 960px) 25vw, 50vw"
      className={className}
    />
  )
}

export function PairsSection({ data }: { data: HomePage['pairs'] }) {
  const items = (data?.items ?? []).filter((i) => asMedia(i.image)?.url)
  if (!data || data.enabled === false || !items.length) return null
  return (
    <section
      className="hh-pairs"
      aria-labelledby={data.heading ? 'hh-pairs-title' : undefined}
      aria-label={data.heading ? undefined : 'Izdvojene kategorije'}
    >
      {data.heading ? (
        <h2 id="hh-pairs-title" className="hh-h5 hh-pairs__title">
          {data.heading}
        </h2>
      ) : null}
      <ul
        className="hh-pairs__list"
        style={{ '--pairs-cols': items.length } as React.CSSProperties}
      >
        {items.map((item, i) => {
          const swap = asMedia(item.swapImage)
          return (
            <li key={item.id ?? i}>
              <Link href={item.link || '/kolekcije/sve'} className="hh-pairs__tile">
                {/* Slika je ukras: naziv kartice je ime linka */}
                <span className="hh-pairs__media">
                  <TileImage
                    media={asMedia(item.image)!}
                    className={swap?.url ? 'hh-pairs__base' : undefined}
                  />
                  {swap?.url ? <TileImage media={swap} className="hh-pairs__swap" /> : null}
                </span>
                <span className="hh-pairs__label">{item.title}</span>
              </Link>
            </li>
          )
        })}
      </ul>
      {data.bandText || data.bandLinkLabel ? (
        <p
          className="hh-pairs__band"
          style={{ '--pairs-band': safeColor(data.bandColor, '#f1350f') } as React.CSSProperties}
        >
          {data.bandText}{' '}
          {data.bandLinkLabel ? (
            <Link href={data.bandLink || '/kolekcije/sve'}>{data.bandLinkLabel}</Link>
          ) : null}
        </p>
      ) : null}
    </section>
  )
}
