import 'server-only'
import { getReviewSummary } from '@/lib/catalog/reviews'
import { unstable_cache } from 'next/cache'
import type { HomePage, Media, Post, ShopCollection } from '@/payload-types'
import { getHomePage, getPromoBar, isProduct } from '@/lib/data'
import { getPosts } from '@/lib/blog'
import {
  getAllListingProducts,
  getCollectionBySlug,
  productsInCollection,
  type ListingProduct,
} from '@/lib/catalog/listing'
import { getPayload } from '@/lib/payload'
import { mediaSrc } from '@/lib/media'

/**
 * Podaci za početnu u Happy Socks rasporedu. Samo čitanje, kroz iste keširane upite i iste
 * revalidacione tagove kao ostatak sajta; CMS šema i podaci se ne menjaju.
 */

/** Kolekcije iz menija sa slikom (za red kvadratnih kartica). */
const getMenuCollectionsWithImages = unstable_cache(
  async () => {
    const { docs } = await (
      await getPayload()
    ).find({
      collection: 'shop-collections',
      where: { showInMenu: { equals: true } },
      sort: 'menuOrder',
      depth: 1,
      limit: 20,
      select: {
        title: true,
        slug: true,
        image: true,
        homeImage: true,
        heroHeading: true,
        heroText: true,
        heroColor: true,
      },
    })
    return docs as Pick<
      ShopCollection,
      'id' | 'title' | 'slug' | 'image' | 'homeImage' | 'heroHeading' | 'heroText' | 'heroColor'
    >[]
  },
  ['happy-home-menu-collections-v3'],
  { tags: ['navigation', 'collections', 'media'] },
)

export type CollectionBlock = {
  title: string
  slug: string
  image: Media | null
  /** Posebna slika za sekciju na početnoj; ako je nema, koristi se `image`. */
  homeImage: Media | null
  heroHeading: string | null
  heroText: string | null
  heroColor: string | null
  products: ListingProduct[]
}

export type HappyHomeData = {
  home: HomePage
  promo: { text: string; url: string | null } | null
  rating: { average: number; count: number } | null
  collections: CollectionBlock[]
  featured: ListingProduct[]
  posts: Post[]
}

/**
 * Mreže na početnoj imaju do 4 proizvoda. Ako kolekcija ima manje, dopunjuje se ostalim proizvodima
 * iz kataloga, ali samo onima koji ne pripadaju suprotnom polu: u muškoj mreži nema ženskih modela
 * i obrnuto (unisex, npr. sport, može u obe). Pol se čita iz tipa proizvoda i tagova (muske / zenske).
 */
const GRID = 4
type Gender = 'muske' | 'zenske' | null
const genderOf = (p: ListingProduct): Gender => {
  const keys = [p.productType ?? '', ...p.tags].map((t) => t.toLowerCase())
  const m = keys.includes('muske')
  const z = keys.includes('zenske')
  return m && !z ? 'muske' : z && !m ? 'zenske' : null
}
function fillTo(
  list: ListingProduct[],
  all: ListingProduct[],
  gender: Gender = null,
): ListingProduct[] {
  if (list.length >= GRID) return list.slice(0, GRID)
  const ids = new Set(list.map((p) => p.id))
  const fits = (p: ListingProduct) => {
    const g = genderOf(p)
    return gender ? g === gender || g === null : true
  }
  const rest = all
    .filter((p) => !ids.has(p.id) && fits(p))
    .sort((a, b) => Number(b.available) - Number(a.available))
  return [...list, ...rest].slice(0, GRID)
}

/** Pol kolekcije: zajednički pol svih njenih proizvoda (ako su svi muški ili svi ženski). */
function collectionGender(list: ListingProduct[]): Gender {
  const gs = new Set(list.map(genderOf))
  return gs.size === 1 ? [...gs][0] : null
}

const asMedia = (m: unknown): Media | null =>
  m && typeof m === 'object' && 'url' in m ? (m as Media) : null

export async function getHappyHomeData(): Promise<HappyHomeData> {
  const [home, promoBar, menu, all, posts] = await Promise.all([
    getHomePage(),
    getPromoBar(),
    getMenuCollectionsWithImages(),
    getAllListingProducts(),
    getPosts(),
  ])

  // Izdvojeni proizvodi: redosled iz CMS-a, podaci kartice iz kataloga (cena, boje, zaliha).
  const featuredIds = (home.featured?.products ?? []).filter(isProduct).map((p) => p.id)
  const featured = fillTo(
    featuredIds.map((id) => all.find((p) => p.id === id)).filter(Boolean) as ListingProduct[],
    all,
  )

  const collections = await Promise.all(
    menu.map(async (c) => {
      const full = c.slug ? await getCollectionBySlug(c.slug) : null
      return {
        title: c.title,
        slug: c.slug ?? '',
        image: asMedia(c.image),
        homeImage: asMedia(c.homeImage),
        heroHeading: c.heroHeading ?? null,
        heroText: c.heroText ?? null,
        heroColor: c.heroColor ?? null,
        products: (() => {
          const own = full ? productsInCollection(all, full) : []
          // Ručno birane kolekcije prikazuju samo izabrane proizvode, bez dopune iz kataloga
          return full?.type === 'manual'
            ? own.slice(0, GRID)
            : fillTo(own, all, collectionGender(own))
        })(),
      }
    }),
  )

  // Prosek iz odobrenih recenzija kupaca (Prodaja > Recenzije)
  const rating = await getReviewSummary()

  const promo =
    promoBar.enabled && promoBar.text ? { text: promoBar.text, url: promoBar.url ?? null } : null

  return { home, promo, rating, collections, featured, posts }
}

export type QuickLink = { label: string; href: string; thumb: string | null }

/**
 * Brzi linkovi za plutajuće pilule (dole desno, kao na originalu): kolekcije iz menija sa sličicom
 * prvog proizvoda iz kolekcije, pa "Sve čarape". Samo čitanje iz istih keširanih upita.
 */
export async function getQuickLinks(): Promise<QuickLink[]> {
  const [menu, all] = await Promise.all([getMenuCollectionsWithImages(), getAllListingProducts()])
  const thumb = (p?: ListingProduct) => (p?.image?.url ? mediaSrc(p.image.url) : null)
  const links = await Promise.all(
    menu
      .filter((c) => c.slug)
      .map(async (c) => {
        const full = await getCollectionBySlug(c.slug!)
        const own = full ? productsInCollection(all, full) : []
        return {
          label: c.title,
          href: `/kolekcije/${c.slug}`,
          thumb: thumb(own.find((p) => p.available) ?? own[0]),
        }
      }),
  )
  return [
    ...links.slice(0, 3),
    {
      label: 'Sve čarape',
      href: '/kolekcije/sve',
      thumb: thumb(all.find((p) => p.available) ?? all[0]),
    },
  ]
}
