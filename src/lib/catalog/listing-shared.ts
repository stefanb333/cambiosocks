import type { Media } from '@/payload-types'
import { CATEGORY_OPTIONS, PATTERN_OPTIONS } from './constants'

/** Tipovi i čiste funkcije kataloga (filteri, sortiranje): rade i na serveru i u pregledaču. */

/** Podaci jednog proizvoda potrebni za karticu i filtere (mali, keširani skup). */
export type ListingProduct = {
  id: number
  slug: string
  title: string
  shortDescription: string | null
  image: Pick<Media, 'url' | 'alt' | 'width' | 'height' | 'focalX' | 'focalY'> | null
  minPrice: number
  compareAtPrice: number | null
  available: boolean
  sizes: string[]
  colors: { name: string; hex: string }[]
  category: string[]
  pattern: string[]
  productType: string | null
  tags: string[]
  /** Ručna oznaka na kartici (CMS); prazno = automatski "Termo" za termo modele. */
  cardTag?: string | null
  hideCardTag?: boolean
  createdAt: string
  searchText: string
  pack: string | null
  /** Ručne kolekcije u kojima je proizvod označen. */
  collectionIds: number[]
}

/** Predlog u pretrazi headera (/api/search, D-065). */
export type SearchHit = {
  slug: string
  title: string
  price: number
  compareAtPrice: number | null
  image: { src: string; alt: string } | null
}

export type Filters = {
  sizes: string[]
  colors: string[]
  category: string[]
  pattern: string[]
  /** Dužina čarape (izvedeno iz naziva i tipa proizvoda, vidi sockLength) */
  length: string[]
  price: [number, number] | null
}

/** Dužine čarape za filter (redosled kao u zahtevu). */
export const LENGTH_OPTIONS = [
  { value: '3-4', label: '3/4' },
  { value: 'nazuvice', label: 'Nazuvice' },
  { value: 'regularne', label: 'Regularne' },
  { value: 'sport', label: 'Sport' },
] as const

/**
 * Dužina čarape. U CMS-u ne postoji polje za dužinu (a nova polja se ne dodaju), pa se izvodi iz naziva,
 * tagova i tipa proizvoda: "nazuvice/stopalice" -> nazuvice, "3/4" ili "dokolenice" -> 3/4,
 * "sport" ili tip sport -> sport, sve ostalo -> regularne.
 */
export function sockLength(p: Pick<ListingProduct, 'title' | 'tags' | 'productType'>): string {
  const t = `${p.title} ${p.tags.join(' ')}`.toLowerCase()
  if (/nazuvic|stopalic|sneaker|no.?show/.test(t)) return 'nazuvice'
  // I tag "3-4" znači 3/4, i kada oznake nema u nazivu
  if (/3[/-]4(?!\d)|tri\s*četvrt|dokolen|visoke/.test(t)) return '3-4'
  if (/sport/.test(t) || p.productType === 'sport') return 'sport'
  return 'regularne'
}

/** Termo model: reč "termo" u nazivu ili u tagovima. Muške i ženske stranice ih izdvajaju u svoju grupu. */
export function packLabel(slug: string, text: string): string | null {
  if (/(^|\D)12[\s-]pari/.test(`${slug} ${text}`)) return 'Pakovanje: 12 pari'
  return /jedan par/.test(text) ? 'Cena je za 1 par' : 'Pakovanje: 12 pari'
}

export function isTermo(p: Pick<ListingProduct, 'title' | 'tags'>): boolean {
  return /termo/i.test(`${p.title} ${p.tags.join(' ')}`)
}

/** Medicinski model (reč "medicinske" u nazivu ili tagovima): kartica dobija crveni krst. */
export function isMedical(p: Pick<ListingProduct, 'title' | 'tags'>): boolean {
  return /medicinsk/i.test(`${p.title} ${p.tags.join(' ')}`)
}

/** Natpis preko slike kartice: ručna oznaka iz CMS-a, inače "Termo" za termo modele, ili ništa. */
export function cardTagText(
  p: Pick<ListingProduct, 'title' | 'tags' | 'cardTag' | 'hideCardTag'>,
): string | null {
  if (p.hideCardTag) return null
  const own = p.cardTag?.trim()
  if (own) return own
  return isTermo(p) ? 'Termo' : null
}

export const SORTS = {
  featured: 'Izdvojeno',
  newest: 'Najnovije',
  'price-asc': 'Cena: niža ka višoj',
  'price-desc': 'Cena: viša ka nižoj',
  'title-asc': 'Naziv: A-Ž',
} as const
export type SortKey = keyof typeof SORTS

export const PAGE_SIZE = 16

type Params = Record<string, string | string[] | undefined>
const list = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v : v ? v.split(',') : []).map((s) => s.trim()).filter(Boolean)

export function parseFilters(params: Params): {
  filters: Filters
  sort: SortKey | null
  page: number
} {
  const price = typeof params.cena === 'string' ? params.cena.split('-').map(Number) : null
  const sort =
    typeof params.sort === 'string' && params.sort in SORTS ? (params.sort as SortKey) : null
  const page = Math.max(1, Number(params.strana) || 1)
  return {
    filters: {
      sizes: list(params.velicina),
      colors: list(params.boja),
      category: list(params.kategorija),
      pattern: list(params.dezen),
      length: list(params.duzina),
      price:
        price && price.length === 2 && price.every(Number.isFinite) ? [price[0], price[1]] : null,
    },
    sort,
    page,
  }
}

export function applyFilters(products: ListingProduct[], f: Filters): ListingProduct[] {
  return products.filter(
    (p) =>
      (!f.sizes.length || p.sizes.some((s) => f.sizes.includes(s))) &&
      (!f.colors.length || p.colors.some((c) => f.colors.includes(c.name))) &&
      (!f.category.length || p.category.some((c) => f.category.includes(c))) &&
      (!f.pattern.length || p.pattern.some((c) => f.pattern.includes(c))) &&
      (!f.length?.length || f.length.includes(sockLength(p))) &&
      (!f.price || (p.minPrice >= f.price[0] && p.minPrice <= f.price[1])),
  )
}

export function sortProducts(products: ListingProduct[], sort: SortKey): ListingProduct[] {
  const copy = [...products]
  switch (sort) {
    case 'newest':
      return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    case 'price-asc':
      return copy.sort((a, b) => a.minPrice - b.minPrice)
    case 'price-desc':
      return copy.sort((a, b) => b.minPrice - a.minPrice)
    case 'title-asc':
      return copy.sort((a, b) => a.title.localeCompare(b.title, 'sr-Latn'))
    default:
      return copy
  }
}

/** Opcije filtera iz proizvoda u kolekciji (samo vrednosti koje postoje). */
export function facetOptions(products: ListingProduct[]) {
  const sizes = [...new Set(products.flatMap((p) => p.sizes))].sort(
    (a, b) => parseFloat(a) - parseFloat(b),
  )
  const colorMap = new Map<string, string>()
  products.forEach((p) => p.colors.forEach((c) => colorMap.set(c.name, c.hex)))
  const usedCategory = new Set(products.flatMap((p) => p.category))
  const usedPattern = new Set(products.flatMap((p) => p.pattern))
  const prices = products.map((p) => p.minPrice)
  return {
    sizes,
    colors: [...colorMap].map(([name, hex]) => ({ name, hex })),
    category: CATEGORY_OPTIONS.filter((o) => usedCategory.has(o.value)).map((o) => ({
      value: o.value,
      label: o.label,
    })),
    pattern: PATTERN_OPTIONS.filter((o) => usedPattern.has(o.value)).map((o) => ({
      value: o.value,
      label: o.label,
    })),
    // Sve četiri dužine su uvek prikazane (kao na originalu); bez proizvoda su onemogućene u panelu.
    length: LENGTH_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
    price: prices.length
      ? ([Math.min(...prices), Math.max(...prices)] as [number, number])
      : ([0, 0] as [number, number]),
  }
}

/** "Veličine 34-46": najmanji i najveći broj iz vrednosti veličina (npr. "34-36", "44-46"). */
export function sizeRangeLabel(sizes: string[]): string | null {
  const nums = sizes.flatMap((s) => (s.match(/\d+/g) ?? []).map(Number))
  if (!nums.length) return null
  const min = Math.min(...nums)
  const max = Math.max(...nums)
  return min === max ? `Veličina ${min}` : `Veličine ${min}-${max}`
}

/** Lagani podaci za klijentski panel filtera (brojanje rezultata uživo). */
export function facetIndex(products: ListingProduct[]) {
  return products.map((p) => ({
    s: p.sizes,
    c: p.colors.map((c) => c.name),
    k: p.category,
    d: p.pattern,
    l: sockLength(p),
    p: p.minPrice,
  }))
}

/** "1 proizvod", "2 proizvoda", "5 proizvoda" (11-14 proizvoda) */
export function pluralProizvod(n: number) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return `${n} proizvod`
  return `${n} proizvoda`
}
