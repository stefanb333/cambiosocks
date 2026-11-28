import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { ImageBlock, Newsletter } from '@/components/home-happy/HappyHome'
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
import { getHomePage } from '@/lib/data'
import { lexicalToPlainText } from '@/lib/richtext'
import { breadcrumbSchema, collectionSchema, jsonLdGraph } from '@/lib/seo'
import type { Media } from '@/payload-types'
import type { Metadata } from 'next'

type Props = { params: Promise<{ slug: string }> }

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
  const products = productsInCollection(all, collection).map((p) => ({ ...p, searchText: '' }))

  const links = (collection.quickLinks ?? [])
    .filter((c) => typeof c === 'object')
    .map((c) => {
      const col = c as { slug?: string | null; title: string }
      return {
        label: col.slug === 'sve' ? 'Svi proizvodi' : col.title,
        href: `/kolekcije/${col.slug}`,
        active: col.slug === collection.slug,
      }
    })

  // Promo kartica u mreži (kao na originalu): CTA baner sa početne, slika za kolekciju.
  const cta = home.ctaBanner
  const promoImage = (cta?.collectionImage ?? cta?.image) as Media | null
  const promo =
    promoImage?.url && cta?.cta?.url
      ? {
          src: mediaSrc(promoImage.url)!,
          alt: promoImage.alt ?? '',
          text: cta.text ?? null,
          label: cta.cta.label || 'Pogledaj kolekciju',
          href: cta.cta.url,
        }
      : null

  const catalog = {
    slug: collection.slug ?? slug,
    products,
    defaultSort: ((collection.defaultSort as SortKey) || 'featured') as SortKey,
    links,
    promo,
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
        />
        <section aria-label="Proizvodi">
          <Suspense fallback={<HappyCatalog {...catalog} />}>
            <HappyCatalogFromUrl {...catalog} />
          </Suspense>
        </section>
        {/* Slika sa trakom u boji ispod proizvoda (Kolekcija -> Slika ispod proizvoda u adminu) */}
        <ImageBlock
          image={(collection.banner?.image as Media | null) ?? null}
          title={collection.banner?.title}
          text={collection.banner?.text}
          cta={
            collection.banner?.ctaLabel && collection.banner?.ctaUrl
              ? { label: collection.banner.ctaLabel, url: collection.banner.ctaUrl }
              : null
          }
          color={collection.banner?.bandColor}
          wide
        />
        <HappyFaq items={faq} />
        <Newsletter data={home.newsletter} />
      </main>
    </>
  )
}
