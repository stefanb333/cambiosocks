import Link from 'next/link'
import { HappyCheckoutForm } from '@/components/shop-happy/HappyCheckoutForm'
import '@/components/home-happy/happy-home.css'
import '@/components/pages-happy/happy-pages.css'
import '@/components/shop-happy/happy-checkout.css'
import { getShopInfo } from '@/lib/data'
import { availableProviders } from '@/lib/payments'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Poručivanje',
  robots: { index: false, follow: false },
}

/** Checkout kao na originalu (/gl/checkout/address): zaglavlje samo sa logom, bez navigacije. */
export default async function CheckoutPage() {
  const shop = await getShopInfo()
  const [payment] = availableProviders({ total: 0, currency: 'RSD', country: 'Srbija' })
  const note = [
    shop.deliveryEstimate ? `Dostava za ${shop.deliveryEstimate}` : null,
    'Plaćanje pouzećem',
    'Šaljemo širom Srbije',
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <>
      <header className="hh-co-head">
        <Link href="/" aria-label="Cambio, početna" className="hit">
          <img
            src="/figma/logo-dark.svg"
            alt=""
            width={94}
            height={44}
            className="h-9 w-[76px] lg:h-11 lg:w-[94px]"
          />
        </Link>
      </header>
      <main id="sadrzaj">
        <HappyCheckoutForm
          deliveryEstimate={shop.deliveryEstimate || '2 do 5 radnih dana'}
          paymentLabel={payment?.label ?? 'Plaćanje pouzećem'}
          paymentDescription={payment?.description ?? ''}
          freeShippingThreshold={shop.freeShippingThreshold}
          note={note}
        />
      </main>
    </>
  )
}
