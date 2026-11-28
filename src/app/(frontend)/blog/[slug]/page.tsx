import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Media } from '@/payload-types'
import { Newsletter } from '@/components/home-happy/HappyHome'
import { Header } from '@/components/layout/Header'
import { WordReveal } from '@/components/motion/WordReveal'
import { JsonLd } from '@/components/seo/JsonLd'
import { CmsImage } from '@/components/ui/CmsImage'
import { formatDateSr, getPostBySlug, getPosts } from '@/lib/blog'
import { absoluteUrl, articleSchema, breadcrumbSchema, jsonLdGraph } from '@/lib/seo'
import { getHomePage } from '@/lib/data'
import '@/components/home-happy/happy-home.css'
import '@/components/home-happy/happy-shop.css'
import '@/components/pages-happy/happy-pages.css'

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getPosts()).map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) return {}
  const og = typeof post.coverImage === 'object' ? post.coverImage.url : undefined
  return {
    title: post.seo?.title || post.title,
    description: post.seo?.description || post.excerpt || undefined,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: 'article',
      title: post.title,
      publishedTime: post.publishedAt ?? undefined,
      images: og ? [{ url: og }] : undefined,
    },
  }
}

/**
 * Članak u rasporedu www.happysocks.com/gl/happynews/...: naslovna slika preko cele širine,
 * veliki naslov verzalom, uža centrirana kolona teksta, zatim još članaka i newsletter.
 */
export default async function PostPage({ params }: Props) {
  const { slug } = await params
  const [post, posts, home] = await Promise.all([getPostBySlug(slug), getPosts(), getHomePage()])
  if (!post) notFound()
  const more = posts.filter((p) => p.id !== post.id).slice(0, 3)
  const date = formatDateSr(post.publishedAt)
  const cover =
    typeof post.coverImage === 'object' && post.coverImage?.url ? post.coverImage.url : null
  const jsonLd = jsonLdGraph(
    articleSchema({
      slug: post.slug ?? slug,
      title: post.title,
      description: post.seo?.description || post.excerpt || post.subtitle || post.title,
      image: cover ? absoluteUrl(cover) : undefined,
      publishedAt: post.publishedAt,
      updatedAt: post.updatedAt,
    }),
    breadcrumbSchema([
      { name: 'Početna', path: '/' },
      { name: 'Blog', path: '/blog' },
      { name: post.title, path: `/blog/${post.slug ?? slug}` },
    ]),
  )

  return (
    <>
      <Header variant="overlay" />
      <main id="sadrzaj" className="hh">
        <JsonLd data={jsonLd} />
        <article>
          <div className="hh-article__media">
            <CmsImage
              media={post.coverImage}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
          </div>
          <header className="hh-article__head">
            <p className="hh-article__crumb">
              <Link href="/blog">Cambio Blog</Link>
              {post.tags?.length ? ` / ${post.tags.join(', ')}` : ''}
            </p>
            <h1 className="hh-article__title">{post.title}</h1>
            <p className="hh-article__meta">
              {date ? `Objavljeno ${date} · ` : ''}
              {post.readTime ?? 1} min čitanja
            </p>
          </header>
          <div className="hh-article__body">
            <RichText data={post.content} />
            <p className="hh-article__back">
              <Link href="/blog">← Svi članci</Link>
            </p>
          </div>
        </article>

        {more.length ? (
          <section aria-labelledby="hh-more" className="hh-soon-section">
            <h2 id="hh-more" className="hh-h5 hh-promo__title hh-scallop">
              Još sa bloga
            </h2>
            <ul
              className="hh-promo__cards"
              style={{ '--cols-m': 1, '--cols-d': more.length } as React.CSSProperties}
            >
              {more.map((p) => (
                <li key={p.id} className="hh-card">
                  <Link href={`/blog/${p.slug}`}>
                    <div className="hh-media" style={{ aspectRatio: '3 / 2' }}>
                      <CmsImage
                        media={p.coverImage as Media}
                        alt=""
                        fill
                        sizes="(min-width: 960px) 33vw, 100vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="hh-card__text hh-scallop">
                      <h3 className="hh-card__title">{p.title}</h3>
                      {p.excerpt ? <p className="hh-card__desc">{p.excerpt}</p> : null}
                    </div>
                  </Link>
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
