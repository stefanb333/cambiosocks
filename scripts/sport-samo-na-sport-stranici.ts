/**
 * Jednokratno: 3/4, nazuvice, sportski i trening modeli (i sve što u nazivu ima "sport") prelaze
 * na tip "Sport", pa nestaju sa strana Muške i Ženske čarape (one biraju po tipu proizvoda) i
 * pojavljuju se na strani Sportske čarape (ručna kolekcija sport-i-aktivne). Posle primene
 * pokrenuti scripts/revalidate.mjs.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/sport-samo-na-sport-stranici.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)

const IDS = [13, 14, 15, 16, 20, 21, 22, 23, 24, 25, 33, 49, 72]
const SPORT_COLLECTION = 4

const found = await payload.find({
  collection: 'products',
  where: { id: { in: IDS } },
  limit: 100,
  depth: 0,
  select: { title: true, productType: true, status: true },
})
if (found.docs.length !== IDS.length) throw new Error('nisu pronađeni svi proizvodi')
for (const p of found.docs) console.log(p.id, p.status, p.productType, '->', 'sport |', p.title)

const col = await payload.findByID({ collection: 'shop-collections', id: SPORT_COLLECTION, depth: 0 })
const current = (col.products ?? []).map((p) => (typeof p === 'object' ? p.id : p))
const next = [...new Set([...current, ...IDS])]
console.log('sport kolekcija:', current.join(','), '->', next.join(','))

if (APPLY) {
  for (const id of IDS)
    await payload.update({
      collection: 'products',
      id,
      context: { disableRevalidate: true, skipAggregateSync: true },
      data: { productType: 'sport' },
    })
  await payload.update({
    collection: 'shop-collections',
    id: SPORT_COLLECTION,
    context: { disableRevalidate: true },
    data: { products: next },
  })
}
console.log(APPLY ? 'gotovo' : 'samo pregled')
process.exit(0)
