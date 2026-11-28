'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useSyncExternalStore } from 'react'
import type { ListingProduct } from '@/lib/catalog/listing-shared'
import { normalizeSearch } from '@/lib/slugify'
import { HappyCatalog } from './HappyCatalog'

const noopSubscribe = () => () => {}

/**
 * Pretraga za statični pregled (out folder bez servera): isti izgled i isto pravilo poređenja kao
 * /pretraga na serveru (normalizeSearch, sve reči moraju da postoje), ali se pojam čita iz adrese u pregledaču.
 */
export function StaticSearch({
  products,
  links,
}: {
  products: ListingProduct[]
  links: { label: string; href: string; active: boolean }[]
}) {
  const params = useSearchParams()
  // HTML je izvezen bez pojma; pojam iz adrese se čita tek posle hidratacije (bez neslaganja sa HTML-om).
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
  const q = hydrated ? (params.get('q') ?? '').trim().slice(0, 80) : ''
  const words = normalizeSearch(q).split(' ').filter(Boolean)
  const found = words.length
    ? products.filter((p) => {
        const hay = `${normalizeSearch(p.title)} ${p.searchText}`
        return words.every((w) => hay.includes(w))
      })
    : []
  const query = hydrated ? Object.fromEntries(params.entries()) : {}

  return (
    <>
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
            key={q}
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
          query={query}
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
    </>
  )
}
