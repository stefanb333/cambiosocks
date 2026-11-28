import { CartLayer } from '@/components/shop-happy/CartLayer'
import { CartView } from '@/components/shop-happy/CartView'
import '@/components/home-happy/happy-home.css'
import '@/components/pages-happy/happy-pages.css'
import '@/components/shop-happy/happy-checkout.css'

/** Korpa otvorena klikom: sloj preko trenutne stranice (kao na originalu), adresa je /korpa. */
export default function CartModal() {
  return (
    <CartLayer>
      <CartView />
    </CartLayer>
  )
}
