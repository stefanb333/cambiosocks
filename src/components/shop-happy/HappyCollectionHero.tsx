import Link from 'next/link'
import type { Media } from '@/payload-types'
import { CmsImage } from '@/components/ui/CmsImage'
import { panelStyle } from '@/lib/panel-color'

/**
 * Hero kolekcije kao na originalu (/gl/adults): obojeni blok sa putanjom, naslovom i opisom
 * dole levo, slika kolekcije desno (od 960px pola širine). Navigacija lebdi preko bloka.
 */
export function HappyCollectionHero({
  crumb,
  title,
  text,
  image,
  color,
}: {
  crumb: { label: string; href: string } | null
  title: string
  text?: string | null
  image: Media | null
  /** Boja bloka iz CMS-a; prazno = plava */
  color?: string | null
}) {
  return (
    <section className="hh-chero" style={panelStyle(color)} aria-labelledby="hh-chero-title">
      <div className="hh-chero__content">
        {crumb ? (
          <p className="hh-chero__crumb">
            <Link href={crumb.href}>{crumb.label}</Link>
          </p>
        ) : null}
        <h1 id="hh-chero-title" className="hh-chero__title">
          {title}
        </h1>
        {text ? <p className="hh-chero__text">{text}</p> : null}
      </div>
      {image?.url ? (
        <div className="hh-chero__media">
          <CmsImage
            media={image}
            alt={image.alt ?? ''}
            fill
            priority
            sizes="(min-width: 960px) 50vw, 100vw"
          />
        </div>
      ) : null}
    </section>
  )
}

export function HappyFaq({ items }: { items: { question: string; answer: string }[] }) {
  if (!items.length) return null
  return (
    <section className="hh-faq" aria-label="Česta pitanja">
      {items.map((item) => (
        <details key={item.question}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </section>
  )
}
