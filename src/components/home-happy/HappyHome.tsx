import { NyBand, NyCards, NyShowcase, safeColor } from './NovaGodina'
import Link from 'next/link'
import { getImageProps } from 'next/image'
import { preload } from 'react-dom'
import type { HomePage, Media, Post } from '@/payload-types'
import type { ListingProduct } from '@/lib/catalog/listing-shared'
import { CmsImage } from '@/components/ui/CmsImage'
import { mediaSrc } from '@/lib/media'
import { panelStyle } from '@/lib/panel-color'
import { HappyButton, type HappyButtonTone } from './HappyButton'
import { HappyNewsletterForm } from './HappyNewsletterForm'
import { HappyProductCard } from './HappyProductCard'
import { getHappyHomeData, type CollectionBlock } from './data'
import { PairsSection } from './PairsSection'
import './happy-home.css'

/**
 * Sadržaj početne između headera i footera. Raspored sekcija je iz Figme
 * (fajl Cambio, stranica "v2", 227:1265), a izgled blokova (mreže, maske ivica, dugmad,
 * kartice proizvoda) prati www.happysocks.com/gl/. Boje i fontovi su Cambio tokeni.
 * Svi tekstovi, slike i proizvodi dolaze iz CMS-a.
 *
 * Redosled (Figma okvir -> podaci):
 *  Desktop 1: hero 1440x461                -> Početna > Hero
 *             3 kartice 480x326 + oznake    -> Početna > Kategorije (oznaka = "Oznaka 2")
 *             traka sa ocenom (237)          -> prosek ocena iz Početna > Recenzije
 *  Desktop 2: 4 proizvoda + CTA             -> Početna > Izdvojeni proizvodi
 *             slika 1440x385                -> Početna > CTA baner
 *  Desktop 3: CTA kolekcija (173)           -> 1. kolekcija iz menija
 *             4 proizvoda                   -> proizvodi te kolekcije
 *             slika 1440x385 + CTA           -> 2. kolekcija iz menija
 *  Desktop 4: 4 proizvoda                   -> proizvodi 2. kolekcije
 *             CTA za blog (243)             -> najnoviji blog članak
 *             newsletter (350)              -> Početna > Newsletter
 */
export async function HappyHome() {
  const { home, rating, collections, featured, posts } = await getHappyHomeData()
  const [colA, colB] = collections
  // Sekcija sportskih čarapa ispod izdvojenih proizvoda (slika, tekst i boja iz kolekcije)
  const sport = collections.find((c) => c.slug === 'sport-i-aktivne')
  const collectionCta = home.categories?.cards?.[0]?.cta?.label || 'Pogledaj kolekciju'

  return (
    <div className="hh">
      <Hero hero={home.hero} />
      <CategoryTiles cards={home.categories?.cards ?? []} />
      {rating ? (
        <TextBlock
          tone="yellow"
          edge="scallop"
          className="hh-text--rating"
          title={`Prosečna ocena ${rating.average.toFixed(1).replace('.', ',')} ★`}
        >
          {home.reviews?.subheading ? (
            <p className="hh-text__body">{home.reviews.subheading}</p>
          ) : null}
        </TextBlock>
      ) : null}
      <PairsSection data={home.pairs} />
      <NyShowcase data={home.showcase} />
      <NyCards data={home.giftCards} />
      <NyBand data={home.promoBand} />
      <ProductGrid
        id="izdvojeno"
        title={home.featured?.heading}
        products={featured}
        cta={
          home.ctaBanner?.cta?.url
            ? { label: home.ctaBanner.cta.label || collectionCta, url: home.ctaBanner.cta.url }
            : null
        }
        tone="red-dark"
      />
      {sport ? (
        <>
          <ImageBlock
            image={sport.homeImage ?? sport.image}
            title={sport.heroHeading || sport.title}
            text={sport.heroText}
            cta={{ label: collectionCta, url: `/kolekcije/${sport.slug}` }}
            color={sport.heroColor}
          />
          <ProductGrid
            id={`kolekcija-${sport.slug}`}
            title={sport.title}
            products={sport.products}
            cta={null}
            tone="black"
          />
        </>
      ) : null}
      <ImageBlock
        image={home.ctaBanner?.image as Media | null}
        title={[home.ctaBanner?.headingLine1, home.ctaBanner?.headingLine2]
          .filter(Boolean)
          .join(' ')}
        text={home.ctaBanner?.text}
        cta={
          home.ctaBanner?.cta?.url
            ? { label: home.ctaBanner.cta.label || collectionCta, url: home.ctaBanner.cta.url }
            : null
        }
        color={home.ctaBanner?.bandColor}
      />
      {colA ? (
        <>
          <CollectionBand collection={colA} label={collectionCta} />
          <ProductGrid
            id={`kolekcija-${colA.slug}`}
            products={colA.products}
            cta={null}
            tone="black"
          />
        </>
      ) : null}
      {colB ? (
        <>
          <ImageBlock
            image={colB.image}
            title={colB.heroHeading || colB.title}
            text={colB.heroText}
            cta={{ label: collectionCta, url: `/kolekcije/${colB.slug}` }}
            color={colB.heroColor}
          />
          <ProductGrid
            id={`kolekcija-${colB.slug}`}
            title={colB.title}
            products={colB.products}
            cta={null}
            tone="black"
          />
        </>
      ) : null}
      <BlogBand post={posts[0]} />
      <Newsletter data={home.newsletter} />
    </div>
  )
}

/* ---------------------------------------------------------------- 1. Hero */

function Hero({ hero }: { hero: HomePage['hero'] }) {
  const image = hero.image as Media | null
  if (!image?.url) return null
  const mobile = (hero.mobileImage as Media | null) ?? image
  const focal = (m: Media) =>
    typeof m.focalX === 'number' && typeof m.focalY === 'number'
      ? `${m.focalX}% ${m.focalY}%`
      : '50% 50%'

  const common = { alt: image.alt ?? '', sizes: '100vw', quality: 80 }
  const desktop = getImageProps({
    ...common,
    src: mediaSrc(image.url)!,
    width: image.width ?? 2880,
    height: image.height ?? 1464,
  })
  const phone = getImageProps({
    ...common,
    src: mediaSrc(mobile.url)!,
    width: mobile.width ?? 1600,
    height: mobile.height ?? 1600,
  })
  // <picture> nema automatski preload: najavi tačnu sliku (LCP).
  if (mobile === image) {
    preload(desktop.props.src, {
      as: 'image',
      imageSrcSet: desktop.props.srcSet,
      imageSizes: '100vw',
      fetchPriority: 'high',
    })
  } else {
    preload(phone.props.src, {
      as: 'image',
      imageSrcSet: phone.props.srcSet,
      imageSizes: '100vw',
      fetchPriority: 'high',
      media: '(max-width: 959px)',
    })
    preload(desktop.props.src, {
      as: 'image',
      imageSrcSet: desktop.props.srcSet,
      imageSizes: '100vw',
      fetchPriority: 'high',
      media: '(min-width: 960px)',
    })
  }

  const band = hero.subheading || hero.heading
  const showBand = hero.showText !== false && Boolean(band)

  return (
    <section className="hh-hero" aria-labelledby="hh-hero-title">
      <div className="hh-media">
        <picture>
          {/* Bez optimizacije slika (statični pregled) srcSet ne postoji: tada ide sama slika. */}
          <source
            media="(min-width: 960px)"
            srcSet={desktop.props.srcSet || desktop.props.src}
            sizes="100vw"
          />
          <img
            {...phone.props}
            alt={image.alt ?? ''}
            fetchPriority="high"
            loading="eager"
            style={{ objectPosition: focal(mobile) }}
          />
        </picture>
        {hero.link ? (
          <Link href={hero.link} className="hh-hero__link" aria-label={hero.heading} />
        ) : null}
      </div>
      {/* Kao na originalu: tekst nikad preko slike, nego u traci u boji ispod nje. Naslov (h1) je za čitače ekrana. */}
      <h1 id="hh-hero-title" className="visually-hidden">
        {hero.heading}
      </h1>
      {showBand ? (
        <div
          className="hh-hero__band"
          style={{ '--hero-band': safeColor(hero.bandColor, '#000000') } as React.CSSProperties}
        >
          <p>{band}</p>
        </div>
      ) : null}
    </section>
  )
}

/* ---------------------------------------------------- 2. Kartice kategorija */

type Cards = NonNullable<NonNullable<HomePage['categories']>['cards']>

function CategoryTiles({ cards }: { cards: Cards }) {
  if (!cards.length) return null
  const odd = cards.length % 2 === 1
  return (
    <section aria-label="Kategorije">
      <ul
        className="hh-promo__cards hh-promo__cards--image-only"
        style={{ '--cols-m': 2, '--cols-d': Math.min(cards.length, 4) } as React.CSSProperties}
      >
        {cards.map((card, i) => (
          <li
            key={card.id ?? i}
            className={`hh-card hh-tile ${odd && i === cards.length - 1 ? 'hh-card--span-m' : ''}`}
          >
            <Link href={card.cta?.url || '/kolekcije/sve'}>
              <div className="hh-media">
                {/* Natpis (ZA NJU / ZA NJEGA / SPORT) je deo slike; alt tekst iz biblioteke ga ponavlja za čitače ekrana. */}
                <CmsImage
                  media={card.image}
                  alt={
                    card.image && typeof card.image === 'object'
                      ? card.image.alt || card.tag2 || card.title
                      : card.title
                  }
                  fill
                  sizes="(min-width: 960px) 34vw, 50vw"
                />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ------------------------------------------------------------ Tekst traka */

function TextBlock({
  tone,
  edge,
  title,
  className = '',
  children,
}: {
  tone: 'yellow' | 'yellow-2' | 'black'
  edge?: 'scallop' | 'teeth'
  title?: string | null
  className?: string
  children?: React.ReactNode
}) {
  return (
    <section className={`hh-text hh-text--${tone} ${edge ? `hh-${edge}` : ''} ${className}`}>
      <div className="hh-text__inner">
        {title ? <h2 className="hh-h5 hh-text__title">{title}</h2> : null}
        {children}
      </div>
    </section>
  )
}

/* ---------------------------------------------------- Mreža proizvoda */

function ProductGrid({
  id,
  title,
  products,
  cta,
  tone,
}: {
  id: string
  title?: string | null
  products: ListingProduct[]
  cta: { label: string; url: string } | null
  tone: HappyButtonTone
}) {
  if (!products.length) return null
  return (
    <section
      className={cta ? undefined : 'hh-grid-end'}
      aria-labelledby={title ? `hh-${id}` : undefined}
      aria-label={title ? undefined : 'Proizvodi'}
    >
      {title ? (
        <h2 id={`hh-${id}`} className="hh-h5 hh-grid__title">
          {title}
        </h2>
      ) : null}
      <ul className="hh-grid">
        {products.slice(0, 4).map((p) => (
          <li key={p.id} className="hh-grid__cell">
            <HappyProductCard product={p} />
          </li>
        ))}
        {/* Original uvek ima pun red od 4; prazne bele ćelije umesto sive pozadine mreže */}
        {Array.from({ length: (4 - (Math.min(products.length, 4) % 4)) % 4 }, (_, i) => (
          <li key={`empty-${i}`} className="hh-grid__cell" aria-hidden />
        ))}
      </ul>
      {cta ? (
        <HappyButton href={cta.url} tone={tone} className="hh-grid__more">
          {cta.label}
        </HappyButton>
      ) : null}
    </section>
  )
}

/* ------------------------------------------------ Slika preko cele širine */

function ImageBlock({
  image,
  title,
  text,
  cta,
  color,
}: {
  image: Media | null
  title?: string | null
  text?: string | null
  cta?: { label: string; url: string } | null
  color?: string | null
}) {
  if (!image?.url) return null
  const hasBand = Boolean(title || text || cta)
  return (
    <section className="hh-image" aria-label={title || undefined}>
      <div className="hh-media">
        <CmsImage media={image} alt={title ? '' : (image.alt ?? '')} fill sizes="100vw" />
        {cta ? <Link href={cta.url} className="hh-hero__link" tabIndex={-1} aria-hidden /> : null}
      </div>
      {/* Kao na originalu (Hello Kitty blok): traka u boji ispod slike, tekst levo pa dugme. */}
      {hasBand ? (
        <div
          className="hh-image__band"
          style={
            {
              '--image-band': safeColor(color, '#0462cd'),
              ...panelStyle(color),
            } as React.CSSProperties
          }
        >
          {title ? <h2 className="hh-image__title">{title}</h2> : null}
          {text ? <p className="hh-image__text">{text}</p> : null}
          {cta ? (
            <HappyButton href={cta.url} tone="white">
              {cta.label}
            </HappyButton>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}

/* ----------------------------------------------------- CTA kolekcija traka */

function CollectionBand({ collection, label }: { collection: CollectionBlock; label: string }) {
  return (
    <Link href={`/kolekcije/${collection.slug}`} className="hh-band">
      <h2 className="hh-h5">{collection.heroHeading || collection.title}</h2>
      <span className="hh-band__link">
        {label}
        <svg viewBox="0 0 10 10" width="10" height="10" fill="none" aria-hidden>
          <path d="M3.5 1.5 7 5l-3.5 3.5" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </span>
    </Link>
  )
}

/* ----------------------------------------------------------- CTA za blog */

function BlogBand({ post }: { post?: Post }) {
  if (!post) return null
  return (
    <TextBlock tone="yellow-2" edge="teeth" className="hh-text--blog" title={post.title}>
      {post.excerpt ? <p className="hh-text__body hh-text__excerpt">{post.excerpt}</p> : null}
      <HappyButton href={`/blog/${post.slug}`} tone="black-yellow">
        Pročitaj na blogu
      </HappyButton>
    </TextBlock>
  )
}

/* ------------------------------------------------------ 14. Newsletter */

function highlight(text: string) {
  return text
    .split(/\*\*(.+?)\*\*/g)
    .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))
}

export function Newsletter({ data }: { data: HomePage['newsletter'] }) {
  if (!data?.heading) return null
  return (
    <section id="newsletter" className="hh-news hh-teeth" aria-labelledby="hh-news-title">
      <div className="hh-news__inner">
        <h2 id="hh-news-title" className="hh-news__title">
          {data.heading}
        </h2>
        {data.subheading ? <p className="hh-news__sub">{data.subheading}</p> : null}
        <HappyNewsletterForm placeholder={data.placeholder || 'Tvoja e-mail adresa'} />
        {data.note ? <p className="hh-news__note">{highlight(data.note)}</p> : null}
      </div>
    </section>
  )
}
