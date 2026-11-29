/**
 * Jednokratno: ručna kolekcija "Poklon set" sa proizvodima koji na slici imaju 3 ili 4 para, i
 * kartica "Poklon set" na početnoj vodi na nju. Kolekcija je poslednja stavka u meniju "Odrasli",
 * a blokovi kolekcija na početnoj ostaju isti. Ponovno pokretanje ažurira istu kolekciju.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/poklon-set.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
const SLUG = 'poklon-set'

// Redosled ovde je redosled na stranici
const PRODUCTS = [
  'zenske-termo-carape-sa-masnicama-paket-od-12-pari',
  'zenske-termo-carape-sa-cveticima-12-pari',
  'zenske-termo-carape-sa-masnama-i-sirokom-ranflom-12-pari',
  'zenske-carape-sa-velikom-masnom-12-pari',
  'zenske-carape-sa-masnicama-u-cetiri-boje-12-pari',
  'zenske-carape-sa-masnicama-i-tackicama-12-pari',
  'zenske-3-4-carape-sa-velikim-srcem-12-pari',
  'zenske-3-4-carape-sa-srcima-12-pari',
  'zenske-3-4-carape-na-tufne-12-pari',
  'zenske-3-4-carape-sa-leopard-bordurom-12-pari',
  'zenske-3-4-carape-sa-tigrastom-sarom-12-pari',
  'zenske-carape-sa-tigrastim-dezenom-12-pari',
  'zenske-carape-sa-tufnama-i-prugama-12-pari',
  'zenske-carape-na-sitne-tacke-12-pari',
  'muske-carape-sa-rombovima-12-pari',
  'muske-carape-na-tanke-pruge-12-pari',
  'muske-carape-na-siroke-pruge-12-pari',
]

const find = async (collection: 'products' | 'shop-collections', slug: string) =>
  (await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, depth: 0 }))
    .docs[0]

const ids: number[] = []
for (const slug of PRODUCTS) {
  const doc = await find('products', slug)
  if (!doc) throw new Error('nema proizvoda ' + slug)
  if (ids.includes(doc.id as number)) throw new Error('dupli proizvod ' + slug)
  ids.push(doc.id as number)
}
console.log('proizvoda', ids.length, ids.join(','))

const image = (
  await payload.find({
    collection: 'media',
    // Ista slika ("pokloni prva"): na produkciji je ng-pokloni-3, u lokalnoj bazi ng-pokloni-1
    where: { filename: { in: ['ng-pokloni-3.webp', 'ng-pokloni-1.webp'] } },
    sort: '-filename',
    limit: 1,
    depth: 0,
  })
).docs[0]
const existing = await find('shop-collections', SLUG)
const home = await payload.findGlobal({ slug: 'home-page', depth: 0 })
const cards = home.categories?.cards ?? []
const card = cards.find((c) => c.title === 'Poklon set')
console.log('kolekcija', existing ? 'postoji' : 'nova', '| slika', image?.id ?? '-')
console.log('kartica na početnoj', card ? card.cta?.url : 'nema')

if (APPLY) {
  const data = {
    title: 'Poklon set',
    slug: SLUG,
    type: 'manual',
    products: ids,
    image: image?.id ?? null,
    heroText: 'Čarape u tri i četiri boje ili dezena, spremne za poklon.',
    listHeading: 'Poklon setovi',
    showInMenu: true,
    // Poslednji u meniju: prve kolekcije (blokovi na početnoj, brzi linkovi) ostaju iste
    menuOrder: 99,
  } as never
  const context = { disableRevalidate: true }
  if (existing)
    await payload.update({ collection: 'shop-collections', id: existing.id, context, data })
  else await payload.create({ collection: 'shop-collections', context, data })
  if (card) {
    card.cta = { ...card.cta, url: `/kolekcije/${SLUG}` }
    await payload.updateGlobal({
      slug: 'home-page',
      context,
      data: { categories: { ...home.categories, cards } } as never,
    })
  }
}
console.log(APPLY ? 'primenjeno' : 'samo pregled')
process.exit(0)
