import 'server-only'
import { HappyProductCard } from '@/components/home-happy/HappyProductCard'
import { getAllListingProducts } from '@/lib/catalog/listing'
import { getHomePage, getShopInfo, isProduct } from '@/lib/data'
import { HappyCart } from './HappyCart'

/**
 * Sadržaj korpe sa serverskim podacima (prag besplatne dostave, napomena, "Dopuni porudžbinu").
 * Koristi se i na stranici /korpa i u sloju korpe preko trenutne stranice.
 */
export async function CartView() {
  const [shop, home, all] = await Promise.all([
    getShopInfo(),
    getHomePage(),
    getAllListingProducts(),
  ])
  const ids = (home.featured?.products ?? []).filter(isProduct).map((p) => p.id)
  const picked = ids.map((id) => all.find((p) => p.id === id)).filter(Boolean) as typeof all
  // Izdvojeni proizvodi pa ostali dostupni, do 8 (kao traka na originalu)
  const rest = all.filter((p) => p.available && !picked.some((x) => x.id === p.id))
  const upsell = [...picked, ...rest].slice(0, 8)

  const note = [
    shop.deliveryEstimate ? `Dostava za ${shop.deliveryEstimate}` : null,
    'Plaćanje pouzećem',
    'Šaljemo širom Srbije',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <HappyCart
      freeShippingThreshold={shop.freeShippingThreshold}
      note={note}
      upsell={
        upsell.length ? (
          <ul className="hh">
            {upsell.map((p) => (
              <li key={p.id}>
                <HappyProductCard product={p} />
              </li>
            ))}
          </ul>
        ) : null
      }
    />
  )
}
