import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { Newsletter } from '@/components/home-happy/HappyHome'
import { Header } from '@/components/layout/Header'
import { HappyCatalog } from '@/components/shop-happy/HappyCatalog'
import { StaticSearch } from '@/components/shop-happy/StaticSearch'
import { getAllListingProducts, searchProducts } from '@/lib/catalog/listing'
import { getHomePage, getMenuCollections } from '@/lib/data'
import '@/components/home-happy/happy-home.css'
import '@/components/home-happy/happy-shop.css'
import '@/components/pages-happy/happy-pages.css'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = (await searchParams).q
  return {
    title: typeof q === 'string' && q ? `Pretraga: ${q}` : 'Pretraga',
    robots: { index: false, follow: true },
  }
}

/**
 * Pretraga u rasporedu www.happysocks.com/gl/search: polje za pretragu, pa ista lista kao kolekcija
 * (Filter | Sortiraj | Prikaz, broj proizvoda, mreža, "Učitaj još"). Filteri i strane su u adresi.
 */
export default async function SearchPage({ searchParams }: Props) {
  const query = await searchParams
  const q = typeof query.q === 'string' ? query.q.trim().slice(0, 80) : ''
  const [all, collections, home] = await Promise.all([
    getAllListingProducts(),
    getMenuCollections(),
    getHomePage(),
  ])
  const found = (q ? searchProducts(all, q) : []).map((p) => ({ ...p, searchText: '' }))
  const flat = Object.fromEntries(
    Object.entries(query).filter(([, v]) => typeof v === 'string'),
  ) as Record<string, string>
  const links = [
    { label: 'Svi proizvodi', href: '/kolekcije/sve', active: false },
    ...collections.map((c) => ({ label: c.title, href: `/kolekcije/${c.slug}`, active: false })),
  ]

  // Statični pregled (out folder): nema servera, pa pretragu radi pregledač nad svim proizvodima.
  if (process.env.NEXT_PUBLIC_STATIC_PREVIEW === '1') {
    return (
      <>
        <Header />
        <main id="sadrzaj" className="hh">
          <Suspense fallback={null}>
            <StaticSearch products={all} links={links} />
          </Suspense>
          <Newsletter data={home.newsletter} />
        </main>
      </>
    )
  }

  return (
    <>
      <Header />
      <main id="sadrzaj" className="hh">
        <section className="hh-search">
          <h1 className="hh-h5">{q ? `Rezultati za „${q}“` : 'Pretraga'}</h1>
          <form action="/pretraga" role="search" className="hh-search__form">
            <label htmlFor="pretraga-q" className="visually-hidden">
              Pojam za pretragu
            </label>
            <input
              id="pretraga-q"
              name="q"
              type="search"
              enterKeyHint="search"
              defaultValue={q}
              placeholder="Pretraži čarape"
            />
            <button type="submit" className="hh-btn hh-btn--black">
              Traži
            </button>
          </form>
        </section>

        {q && found.length ? (
          <HappyCatalog
            slug="sve"
            basePath="/pretraga"
            products={found}
            defaultSort="featured"
            links={links}
            promo={null}
            query={flat}
          />
        ) : (
          <div className="hh-search__empty">
            <p className="hh-text__body">
              {q
                ? `Nema proizvoda za „${q}“. Pogledajte naše kolekcije:`
                : 'Unesite naziv proizvoda, boju ili tip čarapa.'}
            </p>
            <ul>
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Newsletter data={home.newsletter} />
      </main>
    </>
  )
}
