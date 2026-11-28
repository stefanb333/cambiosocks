import type { Metadata } from 'next'
import { Header } from '@/components/layout/Header'
import { CartView } from '@/components/shop-happy/CartView'
import '@/components/home-happy/happy-home.css'
import '@/components/pages-happy/happy-pages.css'
import '@/components/shop-happy/happy-checkout.css'

export const metadata: Metadata = {
  title: 'Korpa',
  robots: { index: false, follow: true },
}

/**
 * Korpa u rasporedu www.happysocks.com/gl/checkout/cart. Kad se do nje dođe klikom, otvara se kao sloj
 * preko trenutne stranice (@modal/(.)korpa); ova stranica se vidi pri direktnom otvaranju ili osvežavanju.
 */
export default function CartPage() {
  return (
    <>
      <Header />
      <main id="sadrzaj">
        <CartView />
      </main>
    </>
  )
}
