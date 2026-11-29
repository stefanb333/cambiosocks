import { notFound } from 'next/navigation'
import { Newsletter } from '@/components/home-happy/HappyHome'
import { HappyProductCard } from '@/components/home-happy/HappyProductCard'
import { Header } from '@/components/layout/Header'
import { HappyProductView } from '@/components/shop-happy/HappyProductView'
import { ReviewsSection } from '@/components/shop-happy/ReviewsSection'
import { getProductReviews, reviewStats } from '@/lib/catalog/reviews'
import { getAllListingProducts } from '@/lib/catalog/listing'
import {
  getAllProductSlugs,
  getColorSiblings,
  getProductBySlug,
  relatedProducts,
} from '@/lib/catalog/product'
import { getHomePage, getShopInfo } from '@/lib/data'
import { lexicalToPlainText } from '@/lib/richtext'
import { JsonLd } from '@/components/seo/JsonLd'
import { SITE_URL, breadcrumbSchema, jsonLdGraph, productSchema } from '@/lib/seo'
import type { Metadata } from 'next'
import '@/components/home-happy/happy-home.css'
import '@/components/home-happy/happy-shop.css'

/** Putanja (breadcrumb) i kategorija proizvoda prema tipu: vodi na odgovarajuću kolekciju. */
const TYPE_COLLECTION: Record<string, { name: string; path: string }> = {
  muske: { name: 'Muške čarape', path: '/kolekcije/muske-carape' },
  zenske: { name: 'Ženske čarape', path: '/kolekcije/zenske-carape' },
  sport: { name: 'Sportske čarape', path: '/kolekcije/sport-i-aktivne' },
}

type Props = { params: Promise<{ slug: string }> }

/** Oznake u opisu proizvoda (kao "Reinforced heel & toe" na originalu), samo iz postojećih tagova proizvoda. */
const FEATURE_BY_TAG: Record<string, string> = {
  termo: 'Termo pletivo za hladne dane',
  frotir: 'Frotir za dodatnu mekoću',
  sport: 'Za sport i aktivne dane',
}
const featuresFromTags = (tags: string[]) =>
  [...new Set(tags.map((t) => FEATURE_BY_TAG[t.toLowerCase()]).filter(Boolean))] as string[]

const siteUrl = SITE_URL

export async function generateStaticParams() {
  return (await getAllProductSlugs()).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const data = await getProductBySlug(slug)
  if (!data) return {}
  const { product, gallery } = data
  const description =
    product.seo?.description ||
    product.shortDescription ||
    lexicalToPlainText(product.description).slice(0, 160)
  const og =
    product.seo?.image && typeof product.seo.image === 'object'
      ? product.seo.image.url
      : gallery[0]?.src
  return {
    title: product.seo?.title || product.title,
    description,
    alternates: { canonical: `/proizvodi/${product.slug}` },
    openGraph: {
      type: 'website',
      title: product.seo?.title || product.title,
      description,
      images: og ? [{ url: og }] : undefined,
    },
  }
}

/** Stranica proizvoda u rasporedu www.happysocks.com/gl/: proizvod, slični proizvodi, newsletter. */
export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const [data, all, home, shop] = await Promise.all([
    getProductBySlug(slug),
    getAllListingProducts(),
    getHomePage(),
    getShopInfo(),
  ])
  if (!data) notFound()
  const { product, gallery, options, variants } = data
  const related = relatedProducts(all, product)
  const [reviews, colorSiblings] = await Promise.all([
    getProductReviews(product.id),
    product.colorGroup ? getColorSiblings(product.colorGroup) : Promise.resolve([]),
  ])
  const stats = reviewStats(reviews)
  const fallbackRating =
    product.rating && product.ratingCount
      ? { value: Number(product.rating), count: Number(product.ratingCount) }
      : null
  // Ocena ispod cene: iz odobrenih recenzija, a dok ih nema iz polja ocene u CMS-u.
  const headerRating = stats.count
    ? { value: Number(stats.value.toFixed(1)), count: stats.count, fromReviews: true }
    : fallbackRating

  const parent = TYPE_COLLECTION[product.productType ?? ''] ?? {
    name: 'Sve čarape',
    path: '/kolekcije/sve',
  }
  const kindIndex = (kind: string) => options.findIndex((o) => o.kind === kind)
  const [colorAt, sizeAt] = [kindIndex('color'), kindIndex('size')]
  const seoDescription =
    lexicalToPlainText(product.description) || product.shortDescription || product.title
  const jsonLd = jsonLdGraph(
    productSchema({
      slug,
      title: product.title,
      description: seoDescription.slice(0, 500),
      images: gallery
        .slice(0, 6)
        .map((g) => (g.src.startsWith('http') ? g.src : `${siteUrl}${g.src}`)),
      material: product.material,
      category: parent.name,
      rating: product.rating,
      ratingCount: product.ratingCount,
      reviews,
      variants: variants.map((v) => ({
        id: v.id,
        title: v.title,
        sku: v.sku,
        price: v.price,
        available: v.available,
        color: colorAt >= 0 ? v.values[colorAt] : undefined,
        size: sizeAt >= 0 ? v.values[sizeAt] : undefined,
        // Slika boje varijante (flat), da Google uz svaku varijantu prikaže pravu boju.
        image: (() => {
          const img = gallery.find((g) => g.id === v.imageId)
          return img ? (img.src.startsWith('http') ? img.src : `${siteUrl}${img.src}`) : undefined
        })(),
      })),
    }),
    breadcrumbSchema([
      { name: 'Početna', path: '/' },
      parent,
      { name: product.title, path: `/proizvodi/${slug}` },
    ]),
  )

  const description = [product.shortDescription, lexicalToPlainText(product.description)]
    .filter((t, k, arr) => t && t.trim() && arr.indexOf(t) === k)
    .join('\n\n')
  const shipping = [
    shop.deliveryEstimate ? `Isporuka za ${shop.deliveryEstimate}.` : '',
    shop.shippingPrice ? `Cena dostave ${shop.shippingPrice} RSD.` : '',
    shop.shippingInfo,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <Header variant="overlay" />
      <main id="sadrzaj" className="hh">
        <JsonLd data={jsonLd} />
        <HappyProductView
          title={product.title}
          crumb={
            product.productType && TYPE_COLLECTION[product.productType]
              ? { label: parent.name, href: parent.path }
              : null
          }
          description={description || null}
          material={product.material ?? null}
          care={product.care || shop.defaultCare || null}
          shipping={shipping || null}
          code={variants[0]?.sku?.split('-').slice(0, 2).join('-') ?? null}
          gallery={gallery}
          options={options}
          variants={variants}
          colorSiblings={colorSiblings.length > 1 ? colorSiblings : []}
          currentSlug={product.slug ?? slug}
          features={
            product.features?.length
              ? product.features.map((f) => f.text).filter(Boolean)
              : featuresFromTags(all.find((p) => p.id === product.id)?.tags ?? [])
          }
          rating={headerRating}
          reviews={
            <ReviewsSection
              productId={product.id}
              reviews={reviews}
              stats={stats}
              fallback={fallbackRating}
            />
          }
        />
        <div className="hh-pdp__edge" aria-hidden />

        {related.length ? (
          <section className="hh-related" aria-labelledby="hh-slicni">
            <h2 id="hh-slicni" className="hh-h5 hh-grid__title">
              Možda će ti se svideti
            </h2>
            <ul className="hh-grid">
              {related.slice(0, 4).map((p) => (
                <li key={p.id} className="hh-grid__cell">
                  <HappyProductCard product={p} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <Newsletter data={home.newsletter} />
      </main>
    </>
  )
}
