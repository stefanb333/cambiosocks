import Link from 'next/link'
import { HappyProductCard } from '@/components/home-happy/HappyProductCard'
import { Header } from '@/components/layout/Header'
import { getAllListingProducts } from '@/lib/catalog/listing'
import { getHomePage, isProduct } from '@/lib/data'
import '@/components/home-happy/happy-home.css'
import '@/components/home-happy/happy-shop.css'
import '@/components/pages-happy/happy-pages.css'

/**
 * 404 u rasporedu originala: veliki naslov levo, kratko objašnjenje, podvučen link na početnu,
 * pa izdvojeni proizvodi ispod (original ih najavljuje u tekstu).
 */
export default async function NotFound() {
  const [home, all] = await Promise.all([getHomePage(), getAllListingProducts()])
  const ids = (home.featured?.products ?? []).filter(isProduct).map((p) => p.id)
  const products = ids
    .map((id) => all.find((p) => p.id === id))
    .filter(Boolean)
    .slice(0, 4) as typeof all

  return (
    <>
      <Header />
      <main id="sadrzaj" className="hh">
        <section className="hh-404">
          <h1 className="hh-404__title">Ne možemo da je nađemo...</h1>
          <p className="hh-404__text">
            Izgleda da stranica koju tražite više ne postoji.
            <br />
            Vratite se na početnu ili pogledajte naše najprodavanije modele ispod.
          </p>
          <Link href="/" className="hh-404__link">
            Nazad na početnu
          </Link>
        </section>
        {products.length ? (
          <section aria-labelledby="hh-404-products">
            <h2 id="hh-404-products" className="hh-h5 hh-grid__title">
              Najprodavanije
            </h2>
            <ul className="hh-grid">
              {products.map((p) => (
                <li key={p.id} className="hh-grid__cell">
                  <HappyProductCard product={p} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </>
  )
}
