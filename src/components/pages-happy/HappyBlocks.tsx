import { type JSXConvertersFunction, RichText } from '@payloadcms/richtext-lexical/react'
import Link from 'next/link'
import type { Media, Page } from '@/payload-types'
import { ContactForm } from '@/components/blocks/ContactForm'
import { HappyButton } from '@/components/home-happy/HappyButton'
import { JsonLd } from '@/components/seo/JsonLd'
import { CmsImage } from '@/components/ui/CmsImage'
import { panelStyle } from '@/lib/panel-color'
import { lexicalToPlainText } from '@/lib/richtext'
import { faqSchema, jsonLdGraph } from '@/lib/seo'
import { slugify } from '@/lib/slugify'

const headingIds: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  heading: ({ node, nodesToJSX }) => {
    const Tag = node.tag
    return (
      <Tag id={slugify(lexicalToPlainText({ root: node }))}>
        {nodesToJSX({ nodes: node.children })}
      </Tag>
    )
  },
})

type Block = NonNullable<Page['layout']>[number]
type Of<T extends Block['blockType']> = Extract<Block, { blockType: T }>

export type HelpLink = { label: string; href: string; active: boolean }

/** Blokovi koji idu u raspored "pomoć" (kao /gl/faq/... na originalu). */
export const HELP_BLOCKS = new Set(['faq', 'contact', 'richText'])

/**
 * Statične CMS stranice u rasporedu www.happysocks.com/gl/:
 * - O nama (/gl/about-us): veliki hero, obojene tekstualne trake, redovi slika–tekst naizmenično;
 * - pomoć (/gl/faq/...): obojena traka sa naslovom, levo meni stranica pomoći, desno harmonika ili tekst.
 * Sadržaj i polja su isti kao ranije (RenderBlocks ostaje za slučaj vraćanja).
 */
export function HappyBlocks({
  blocks,
  pageTitle,
  help,
}: {
  blocks: Block[]
  pageTitle: string
  help: HelpLink[]
}) {
  const isHelp = blocks.length > 0 && blocks.every((b) => HELP_BLOCKS.has(b.blockType))
  if (isHelp) return <HelpLayout blocks={blocks} pageTitle={pageTitle} help={help} />

  let storyIndex = 0
  return (
    <>
      {blocks.map((block, i) => {
        switch (block.blockType) {
          case 'pageHero':
            return <Hero key={block.id ?? i} block={block} pageTitle={pageTitle} />
          case 'story':
            return <Story key={block.id ?? i} block={block} reverse={storyIndex++ % 2 === 0} />
          case 'stats':
            return <Stats key={block.id ?? i} block={block} />
          case 'ctaBanner':
            return <Banner key={block.id ?? i} block={block} />
          default:
            return HELP_BLOCKS.has(block.blockType) ? (
              <HelpContent key={block.id ?? i} block={block} />
            ) : null
        }
      })}
    </>
  )
}

/* ----------------------------------------------------------------- O nama */

function Hero({ block, pageTitle }: { block: Of<'pageHero'>; pageTitle: string }) {
  const image = block.image as Media | null
  return (
    <section className="hh-phero" aria-labelledby="hh-phero-title">
      {image?.url ? (
        <CmsImage media={image} alt="" fill priority sizes="100vw" className="object-cover" />
      ) : null}
      <div
        className="hh-phero__shade"
        style={{ opacity: (block.overlay ?? 40) / 100 }}
        aria-hidden
      />
      <div className="hh-phero__content">
        <h1 id="hh-phero-title" className="hh-phero__title">
          {block.heading || pageTitle}
        </h1>
        {block.subheading ? <p className="hh-phero__text">{block.subheading}</p> : null}
      </div>
    </section>
  )
}

function Story({ block, reverse }: { block: Of<'story'>; reverse: boolean }) {
  const images = (block.images ?? []).map((i) => i.image as Media | null).filter(Boolean) as Media[]
  const [main, ...rest] = images
  const blue = block.theme === 'blue'
  return (
    <>
      <section
        className={`hh-row ${reverse ? 'hh-row--reverse' : ''}`}
        aria-labelledby={`hh-row-${block.id}`}
      >
        <div className="hh-row__media">
          {main ? (
            <CmsImage
              media={main}
              alt=""
              fill
              sizes="(min-width: 960px) 50vw, 100vw"
              className="object-cover"
            />
          ) : null}
        </div>
        <div
          className={`hh-row__content ${blue ? 'hh-row__content--blue' : ''}`}
          style={panelStyle(block.bandColor)}
        >
          <h2 id={`hh-row-${block.id}`} className="hh-h5 hh-row__title">
            {block.heading}
          </h2>
          {block.lead ? <p className="hh-row__lead">{block.lead}</p> : null}
          {block.text ? <p className="hh-row__text">{block.text}</p> : null}
          {block.note ? <p className="hh-row__note">{block.note}</p> : null}
        </div>
      </section>
      {rest.length ? (
        <ul
          className="hh-promo__cards hh-strip"
          style={{ '--cols-m': 2, '--cols-d': Math.min(rest.length, 4) } as React.CSSProperties}
        >
          {rest.map((img, i) => (
            // Neparan broj slika: na telefonu zadnja zauzima ceo red, bez praznog polja
            <li
              key={img.id}
              className={`hh-card ${rest.length % 2 && i === rest.length - 1 ? 'hh-card--span-m' : ''}`}
            >
              <div
                className="hh-media"
                style={{
                  aspectRatio: rest.length >= 3 ? '1 / 1' : rest.length === 2 ? '3 / 2' : '3 / 1',
                }}
              >
                <CmsImage
                  media={img}
                  alt={img.alt ?? ''}
                  fill
                  sizes="(min-width: 960px) 25vw, 50vw"
                  className="object-cover"
                />
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  )
}

function Stats({ block }: { block: Of<'stats'> }) {
  const items = block.items ?? []
  return (
    <section
      className="hh-text hh-text--yellow-2 hh-teeth hh-stats-band"
      aria-labelledby={`hh-stats-${block.id}`}
    >
      <div className="hh-text__inner">
        <h2 id={`hh-stats-${block.id}`} className="hh-h5 hh-text__title hh-upper">
          {block.heading}
        </h2>
        {block.description ? (
          <p className="hh-text__body hh-text__narrow">{block.description}</p>
        ) : null}
        {items.length ? (
          <ul className="hh-stats">
            {items.map((item, i) => (
              <li key={item.id ?? i}>
                <span className={`hh-stats__num ${item.highlight ? 'is-hl' : ''}`}>
                  {item.number}
                </span>
                <span className="hh-stats__label">{item.label}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {block.ctaText ? (
          <p className="hh-text__body hh-text__narrow hh-stats__cta">{block.ctaText}</p>
        ) : null}
        {block.cta?.label && block.cta.url ? (
          <HappyButton href={block.cta.url} tone="black-yellow">
            {block.cta.label}
          </HappyButton>
        ) : null}
      </div>
    </section>
  )
}

function Banner({ block }: { block: Of<'ctaBanner'> }) {
  const image = block.image as Media | null
  const title = [block.headingLine1, block.headingLine2].filter(Boolean).join(' ')
  return (
    <section className="hh-image" aria-label={title || undefined}>
      <div className="hh-media">
        {image?.url ? <CmsImage media={image} alt="" fill sizes="100vw" /> : null}
      </div>
      {/* Tekst ispod slike u traci u boji, kao na originalu */}
      {title || block.text || (block.cta?.label && block.cta.url) ? (
        <div className="hh-image__band">
          {title ? <h2 className="hh-image__title">{title}</h2> : null}
          {block.text ? <p className="hh-image__text">{block.text}</p> : null}
          {block.cta?.label && block.cta.url ? (
            <HappyButton href={block.cta.url} tone="white">
              {block.cta.label}
            </HappyButton>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

/* ------------------------------------------------------------------ Pomoć */

function HelpLayout({
  blocks,
  pageTitle,
  help,
}: {
  blocks: Block[]
  pageTitle: string
  help: HelpLink[]
}) {
  return (
    <>
      <section className="hh-help-hero">
        <h1 className="hh-help-hero__title">{pageTitle}</h1>
      </section>
      <div className="hh-help">
        <nav className="hh-help__nav" aria-label="Pomoć">
          <ul>
            {help.map((l) => (
              <li key={l.href}>
                <Link href={l.href} aria-current={l.active ? 'page' : undefined}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hh-help__body">
          {blocks.map((block, i) => (
            <HelpContent key={block.id ?? i} block={block} />
          ))}
        </div>
      </div>
    </>
  )
}

function HelpContent({ block }: { block: Block }) {
  switch (block.blockType) {
    case 'faq': {
      // FAQPage šema: pitanja i odgovori kao činjenice za Google i AI pretraživače.
      const qa = (block.items ?? []).map((q) => ({ question: q.question, answer: q.answer }))
      return (
        <div className="hh-acc">
          {qa.length ? <JsonLd data={jsonLdGraph(faqSchema(qa))} /> : null}
          {block.description ? <p className="hh-help__intro">{block.description}</p> : null}
          {(block.items ?? []).map((item, i) => (
            <details key={item.id ?? i} open={i === 0}>
              <summary>{item.question}</summary>
              <div className="hh-acc__body">{item.answer}</div>
            </details>
          ))}
          {block.support?.show && block.support.title ? (
            <div className="hh-help__support">
              <p className="hh-help__support-title">{block.support.title}</p>
              {block.support.text ? <p>{block.support.text}</p> : null}
              {block.support.availability ? (
                <p className="hh-help__muted">{block.support.availability}</p>
              ) : null}
              {block.support.buttonLabel ? (
                <HappyButton href={block.support.buttonUrl || '/kontakt'} tone="black">
                  {block.support.buttonLabel}
                </HappyButton>
              ) : null}
            </div>
          ) : null}
        </div>
      )
    }
    case 'contact': {
      const tel = block.phone ? `tel:${block.phone.replace(/[^\d+]/g, '')}` : null
      const map = block.address
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(block.address)}`
        : null
      const rows = [
        block.email ? { label: 'E-mail', value: block.email, href: `mailto:${block.email}` } : null,
        block.phone ? { label: 'Telefon', value: block.phone, href: tel } : null,
        block.address ? { label: 'Adresa', value: block.address, href: map } : null,
        block.availability ? { label: 'Radno vreme', value: block.availability, href: null } : null,
      ].filter(Boolean) as { label: string; value: string; href: string | null }[]
      return (
        <div className="hh-acc">
          {block.description ? <p className="hh-help__intro">{block.description}</p> : null}
          <dl className="hh-contact">
            {rows.map((r) => (
              <div key={r.label}>
                <dt>{r.label}</dt>
                <dd>
                  {r.href ? (
                    <a
                      href={r.href}
                      {...(r.href.startsWith('http')
                        ? { target: '_blank', rel: 'noopener noreferrer' }
                        : {})}
                    >
                      {r.value}
                    </a>
                  ) : (
                    r.value
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <div className="hh-help__form">
            <ContactForm
              heading={block.formHeading}
              description={block.formDescription}
              topics={(block.topics ?? '')
                .split('\n')
                .map((t) => t.trim())
                .filter(Boolean)}
              consentText={block.consentText}
              responseNote={block.responseNote}
              successMessage={block.successMessage}
            />
          </div>
        </div>
      )
    }
    case 'richText':
      return (
        <div className="hh-prose">
          <RichText data={block.content} converters={headingIds} />
        </div>
      )
    default:
      return null
  }
}
