import { unstable_cache } from 'next/cache'
import { notFound } from 'next/navigation'
import { Newsletter } from '@/components/home-happy/HappyHome'
import { HappyBlocks } from '@/components/pages-happy/HappyBlocks'
import { getHomePage } from '@/lib/data'
import { Header } from '@/components/layout/Header'
import { JsonLd } from '@/components/seo/JsonLd'
import { getPayload } from '@/lib/payload'
import { breadcrumbSchema, jsonLdGraph, webPageSchema } from '@/lib/seo'
import type { Metadata } from 'next'
import '@/components/home-happy/happy-home.css'
import '@/components/home-happy/happy-shop.css'
import '@/components/pages-happy/happy-pages.css'

type Props = { params: Promise<{ slug: string }> }

/** Tip stranice za schema.org (ostale su WebPage); FAQ blok sam dodaje FAQPage. */
const PAGE_TYPES: Record<string, 'AboutPage' | 'ContactPage'> = {
  'o-nama': 'AboutPage',
  kontakt: 'ContactPage',
}

const getPage = unstable_cache(
  async (slug: string) => {
    const payload = await getPayload()
    const { docs } = await payload.find({
      collection: 'pages',
      where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
      depth: 2,
      limit: 1,
    })
    return docs[0] ?? null
  },
  ['page-by-slug'],
  { tags: ['pages', 'media'] },
)

export async function generateStaticParams() {
  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'pages',
    where: { _status: { equals: 'published' } },
    depth: 0,
    limit: 100,
    select: { slug: true },
  })
  return docs.map((d) => ({ slug: d.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getPage(slug)
  if (!page) return {}
  const og = page.seo?.image && typeof page.seo.image === 'object' ? page.seo.image.url : undefined
  return {
    title: page.seo?.title || page.title,
    description: page.seo?.description || undefined,
    alternates: { canonical: `/${page.slug}` },
    // openGraph zamenjuje onaj iz layout-a, pa bez sopstvene slike ide podrazumevana (/og.jpg).
    openGraph: {
      title: page.seo?.title || page.title,
      description: page.seo?.description || undefined,
      images: [{ url: og ?? '/og.jpg' }],
    },
  }
}

/** Stranice pomoći (levi meni na stranicama pomoći, kao na originalu), redom; prikazuju se samo objavljene. */
const HELP_PAGES = [
  'cesta-pitanja',
  'dostava',
  'povrat-robe',
  'kontakt',
  'uslovi-koriscenja',
  'privatnost',
]

const getHelpPages = unstable_cache(
  async () => {
    const payload = await getPayload()
    const { docs } = await payload.find({
      collection: 'pages',
      where: { and: [{ slug: { in: HELP_PAGES } }, { _status: { equals: 'published' } }] },
      depth: 0,
      limit: 20,
      select: { slug: true, title: true },
    })
    return HELP_PAGES.map((slug) => docs.find((d) => d.slug === slug)).filter(Boolean) as {
      slug: string
      title: string
    }[]
  },
  ['help-pages-2'],
  { tags: ['pages'] },
)

/**
 * Statične stranice iz CMS-a u rasporedu www.happysocks.com/gl/: O nama (/about-us) i stranice
 * pomoći: Česta pitanja, Dostava, Kontakt, Uslovi korišćenja, Privatnost (/faq/...).
 */
export default async function CmsPage({ params }: Props) {
  const { slug } = await params
  const [page, helpPages, home] = await Promise.all([getPage(slug), getHelpPages(), getHomePage()])
  if (!page) notFound()
  const blocks = page.layout ?? []
  const help = helpPages.map((p) => ({
    label: p.title,
    href: `/${p.slug}`,
    active: p.slug === page.slug,
  }))
  const path = `/${page.slug}`
  const jsonLd = jsonLdGraph(
    webPageSchema({
      path,
      title: page.seo?.title || page.title,
      description: page.seo?.description || undefined,
      type: PAGE_TYPES[page.slug ?? ''],
    }),
    breadcrumbSchema([
      { name: 'Početna', path: '/' },
      { name: page.title, path },
    ]),
  )

  return (
    <>
      <Header variant="overlay" />
      <main id="sadrzaj" className="hh">
        <JsonLd data={jsonLd} />
        <HappyBlocks blocks={blocks} pageTitle={page.title} help={help} />
        <Newsletter data={home.newsletter} />
      </main>
    </>
  )
}
