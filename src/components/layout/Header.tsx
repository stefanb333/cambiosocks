import { getQuickLinks } from '@/components/home-happy/data'
import { getAllListingProducts } from '@/lib/catalog/listing'
import { getHeader, getMenuCollections, getShopInfo } from '@/lib/data'
import { mediaSrc } from '@/lib/media'
import { formatPrice } from '@/lib/money'
import { normalizeSearch } from '@/lib/slugify'
import { HeaderClient, type NavItem, type SearchItem } from './HeaderClient'
import { QuickLinks } from './QuickLinks'
import { socialLinks } from './social-links'

/**
 * Navigacija u Happy Socks rasporedu (HeaderClient). "overlay" lebdi preko hero slike,
 * "solid" ostavlja prostor ispod trake. Crna traka: uslovi dostave iz Podešavanja prodavnice.
 */
export async function Header({ variant = 'solid' }: { variant?: 'overlay' | 'solid' }) {
  const [header, collections, shop, products, quickLinks] = await Promise.all([
    getHeader(),
    getMenuCollections(),
    getShopInfo(),
    getAllListingProducts(),
    getQuickLinks(),
  ])
  // Predlozi pretrage: naziv, slug, sličica i tekst za poređenje (isto pravilo kao stranica /pretraga).
  const searchIndex: SearchItem[] = products.map((p) => ({
    t: p.title,
    s: p.slug,
    i: p.image?.url ? mediaSrc(p.image.url) : null,
    h: `${normalizeSearch(p.title)} ${p.searchText}`.slice(0, 400),
  }))
  // Prag besplatne dostave ima prednost; dok nije unet, traka prikazuje rok dostave iz podešavanja.
  const bannerText = header.bannerText?.trim()
    ? header.bannerText.trim()
    : shop.freeShippingThreshold
      ? `Besplatna dostava za porudžbine preko ${formatPrice(shop.freeShippingThreshold)}`
      : shop.deliveryEstimate
        ? `Dostava za ${shop.deliveryEstimate} · ${shop.shippingPrice === 0 ? 'Besplatna dostava na sve porudžbine' : 'Plaćanje pouzećem'}`
        : null

  const items: NavItem[] = (header.navItems ?? []).map((item) => ({
    label: item.label,
    url: item.url || '/',
    children: item.showCollections
      ? collections.map((c) => ({ label: c.title, url: `/kolekcije/${c.slug}` }))
      : (item.children ?? []).map((c) => ({ label: c.label, url: c.url })),
  }))

  return (
    <>
      <HeaderClient
        variant={variant}
        items={items}
        searchPlaceholder={header.searchPlaceholder || 'Pretraži čarape'}
        bannerText={bannerText}
        extrasText={{ text: header.menuNewsletterText, note: header.menuNewsletterNote }}
        searchIndex={searchIndex}
        socials={socialLinks(shop)}
      />
      {/* Plutajući brzi linkovi dole desno (kao na originalu) */}
      <QuickLinks links={quickLinks} />
    </>
  )
}
