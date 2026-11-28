import type { Metadata } from 'next'
import type { Media } from '@/payload-types'
import { HappyButton } from '@/components/home-happy/HappyButton'
import { Newsletter } from '@/components/home-happy/HappyHome'
import { Header } from '@/components/layout/Header'
import { WordReveal } from '@/components/motion/WordReveal'
import { CmsImage } from '@/components/ui/CmsImage'
import { formatDateSr, getPosts } from '@/lib/blog'
import { getHomePage } from '@/lib/data'
import '@/components/home-happy/happy-home.css'
import '@/components/home-happy/happy-shop.css'
import '@/components/pages-happy/happy-pages.css'

// Tekstovi zaglavlja su 1:1 iz Figme (86:969).
const HEADING = 'Cambio blog'
const INTRO =
  'Saveti za izbor, negu i kombinovanje čarapa, vodič za veličine i novosti iz Cambio kolekcija.'

export const metadata: Metadata = {
  title: 'Blog o čarapama: saveti, vodiči i tabela veličina',
  description:
    'Kako izabrati veličinu čarapa, koje čarape za trčanje, kako ih prati da duže traju i kako ih kombinovati: saveti iz Cambio fabrike čarapa.',
  alternates: { canonical: '/blog' },
}

/**
 * Blog u rasporedu www.happysocks.com/gl/happynews: žuta traka sa naslovom i podnaslovom, članci u
 * redovima slika–tekst naizmenično (dugme "Pročitaj članak"), zatim newsletter.
 */
export default async function BlogPage() {
  const [posts, home] = await Promise.all([getPosts(), getHomePage()])
  // Izdvojeni članak ide prvi, ostali po datumu objave (kao i ranije).
  const featured = posts.find((p) => p.featured) ?? posts[0]
  const ordered = featured ? [featured, ...posts.filter((p) => p.id !== featured.id)] : posts

  return (
    <>
      <Header variant="overlay" />
      <main id="sadrzaj" className="hh">
        <section className="hh-blog-hero">
          <h1 className="hh-blog-hero__title">{HEADING}</h1>
          <p className="hh-blog-hero__text">{INTRO}</p>
        </section>

        {ordered.map((post, i) => {
          const date = formatDateSr(post.publishedAt)
          return (
            <section
              key={post.id}
              className={`hh-row hh-row--post ${i % 2 === 1 ? 'hh-row--reverse' : ''}`}
              aria-labelledby={`hh-post-${post.id}`}
            >
              <div className="hh-row__media">
                <CmsImage
                  media={post.coverImage as Media}
                  alt=""
                  fill
                  priority={i === 0}
                  sizes="(min-width: 960px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              <div className="hh-row__content">
                <h2 id={`hh-post-${post.id}`} className="hh-h5 hh-row__title hh-row__title--case">
                  {post.title}
                </h2>
                {post.excerpt ? (
                  <p className="hh-row__text hh-row__text--sm">{post.excerpt}</p>
                ) : null}
                <p className="hh-row__meta">
                  {date ? `${date} · ` : ''}
                  {post.readTime ?? 1} min čitanja
                </p>
                <HappyButton href={`/blog/${post.slug}`} tone="black" className="hh-row__btn">
                  Pročitaj članak
                </HappyButton>
              </div>
            </section>
          )
        })}

        <Newsletter data={home.newsletter} />
      </main>
    </>
  )
}
