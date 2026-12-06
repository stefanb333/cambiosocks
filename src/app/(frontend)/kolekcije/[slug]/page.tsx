import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { Newsletter } from '@/components/home-happy/HappyHome'
import { Header } from '@/components/layout/Header'
import { JsonLd } from '@/components/seo/JsonLd'
import { HappyCatalog, HappyCatalogFromUrl } from '@/components/shop-happy/HappyCatalog'
import { HappyCollectionHero, HappyFaq } from '@/components/shop-happy/HappyCollectionHero'
import { getFaqItems } from '@/components/shop-happy/data'
import { mediaSrc } from '@/lib/media'
import '@/components/home-happy/happy-home.css'
import '@/components/home-happy/happy-shop.css'
import {
  getAllCollectionSlugs,
  getAllListingProducts,
  getCollectionBySlug,
  productsInCollection,
  type SortKey,
} from '@/lib/catalog/listing'
import { isMedical } from '@/lib/catalog/listing-shared'
import { getHomePage } from '@/lib/data'
import { lexicalToPlainText } from '@/lib/richtext'
import { breadcrumbSchema, collectionSchema, jsonLdGraph } from '@/lib/seo'
import type { Media } from '@/payload-types'
import type { Metadata } from 'next'

type Props = { params: Promise<{ slug: string }> }

const NY_SLUG = 'nova-godina'

export async function generateStaticParams() {
  return (await getAllCollectionSlugs()).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const collection = await getCollectionBySlug(slug)
  if (!collection) return {}
  const description =
    collection.seo?.description ||
    collection.heroText ||
    lexicalToPlainText(collection.description).slice(0, 160)
  const og = collection.seo?.image ?? collection.image
  return {
    title: collection.seo?.title || collection.title,
    description,
    alternates: { canonical: `/kolekcije/${collection.slug}` },
    openGraph: {
      title: collection.seo?.title || collection.title,
      description,
      images:
        og && typeof og === 'object' && og.url ? [{ url: og.sizes?.og?.url ?? og.url }] : undefined,
    },
  }
}

/**
 * Stranica kolekcije u rasporedu www.happysocks.com/gl/ (listing): hero kolekcije, traka sa
 * filterom, sortiranjem i prikazom, mreža proizvoda, "Učitaj još", česta pitanja i newsletter.
 * Statična stranica (ISR); filteri iz adrese se primenjuju u pregledaču, kao i ranije.
 */
export default async function CollectionPage({ params }: Props) {
  const { slug } = await params
  const [collection, all, home, faq] = await Promise.all([
    getCollectionBySlug(slug),
    getAllListingProducts(),
    getHomePage(),
    getFaqItems(4),
  ])
  if (!collection) notFound()

  // searchText služi samo za pretragu na serveru; ne šalje se pregledaču.
  const inCollection = productsInCollection(all, collection)
  // Muške i ženske stranice prikazuju i medicinske termo čarape (nemaju tip muške/ženske).
  const withMedical =
    collection.slug === 'muske-carape' || collection.slug === 'zenske-carape'
      ? [
          ...inCollection,
          ...all.filter((p) => isMedical(p) && !inCollection.some((c) => c.id === p.id)),
        ]
      : inCollection
  const products = withMedical.map((p) => ({ ...p, searchText: '' }))

  // Kolekcija "Nova godina" nema svoje brze linkove, pa preuzima one sa "Sve čarape"
  const quickLinks =
    collection.slug === NY_SLUG && !collection.quickLinks?.length
      ? (await getCollectionBySlug('sve'))?.quickLinks
      : collection.quickLinks
  const links = (quickLinks ?? [])
    .filter((c) => typeof c === 'object')
    .map((c) => {
      const col = c as { slug?: string | null; title: string }
      return {
        label: col.slug === 'sve' ? 'Svi proizvodi' : col.title,
        href: `/kolekcije/${col.slug}`,
        active: col.slug === collection.slug,
      }
    })
  // "Novogodišnje" stoji odmah posle prvog linka, da se vidi i na telefonu bez skrolovanja
  if (links.length) {
    const href = `/kolekcije/${NY_SLUG}`
    const rest = links.filter((l) => l.href !== href)
    rest.splice(1, 0, { label: 'Novogodišnje', href, active: collection.slug === NY_SLUG })
    links.splice(0, links.length, ...rest)
  }

  // Promo kartica u mreži (kao na originalu): tekst i dugme sa CTA banera početne, slika iz
  // kolekcije (Kolekcija -> Promo kartica), a ako je nema, slika sa početne. Tekst i dugme
  // kolekcije, ako su upisani, menjaju one sa početne.
  const cta = home.ctaBanner
  const own = collection.banner
  const promoImage = (
    (own?.image as Media | null)?.url ? own?.image : (cta?.collectionImage ?? cta?.image)
  ) as Media | null
  const promoHref = own?.ctaUrl || cta?.cta?.url
  const promo =
    promoImage?.url && promoHref
      ? {
          src: mediaSrc(promoImage.url)!,
          alt: promoImage.alt ?? '',
          text: own?.text || cta?.text || null,
          label: own?.ctaLabel || cta?.cta?.label || 'Pogledaj kolekciju',
          href: promoHref,
        }
      : null

  const catalog = {
    slug: collection.slug ?? slug,
    products,
    defaultSort: ((collection.defaultSort as SortKey) || 'featured') as SortKey,
    links,
    promo,
    // Muške i ženske: "Termo" modeli izdvojeni iznad ostalih
    groups: slug === 'muske-carape' || slug === 'zenske-carape',
    emptyText: products.length
      ? undefined
      : collection.slug === NY_SLUG
        ? 'Novogodišnji modeli stižu uskoro.'
        : `${collection.title} ubrzo stiže.`,
  }

  const jsonLd = jsonLdGraph(
    collectionSchema({
      slug: catalog.slug,
      title: collection.seo?.title || collection.title,
      description:
        collection.seo?.description ||
        collection.heroText ||
        lexicalToPlainText(collection.description).slice(0, 300),
      products: products.map((p) => ({ slug: p.slug, title: p.title })),
    }),
    breadcrumbSchema([
      { name: 'Početna', path: '/' },
      ...(catalog.slug === 'sve' ? [] : [{ name: 'Sve čarape', path: '/kolekcije/sve' }]),
      { name: collection.title, path: `/kolekcije/${catalog.slug}` },
    ]),
  )

  return (
    <>
      <Header variant="overlay" />
      <main id="sadrzaj" className="hh">
        <JsonLd data={jsonLd} />
        <HappyCollectionHero
          crumb={
            collection.slug === 'sve' ? null : { label: 'Svi proizvodi', href: '/kolekcije/sve' }
          }
          title={collection.title}
          text={collection.heroText}
          image={collection.image as Media | null}
          color={collection.heroColor}
        />
        <section aria-label="Proizvodi">
          <Suspense fallback={<HappyCatalog {...catalog} />}>
            <HappyCatalogFromUrl {...catalog} />
          </Suspense>
        </section>
        <HappyFaq items={faq} />
        <Newsletter data={home.newsletter} />
      </main>
    </>
  )
}
