/**
 * Jednokratno: sa stranice "Poklon set" uklanja proizvode (ostaju u prodavnici i ostalim
 * kolekcijama) i upisuje "Kolekcija ubrzo stiže." Stranica bez proizvoda sama prikazuje
 * "Poklon set ubrzo stiže." Ranije izabrani proizvodi se ispisuju, da mogu da se vrate.
 * Posle primene pokrenuti scripts/revalidate.mjs ili sačuvati kolekciju u adminu.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/poklon-set-soon.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)

const collection = (
  await payload.find({
    collection: 'shop-collections',
    where: { slug: { equals: 'poklon-set' } },
    limit: 1,
    depth: 0,
  })
).docs[0]
if (!collection) throw new Error('nema kolekcije poklon-set')
console.log('proizvodi pre:', (collection.products ?? []).join(','))

// Proizvodi koji sami navode ovu kolekciju bi se i dalje prikazivali
const tagged = await payload.find({
  collection: 'products',
  where: { collections: { in: [collection.id] } },
  limit: 1,
  depth: 0,
})
if (tagged.totalDocs) throw new Error('proizvodi sa ovom kolekcijom: ' + tagged.totalDocs)

if (APPLY) {
  await payload.update({
    collection: 'shop-collections',
    id: collection.id,
    context: { disableRevalidate: true },
    data: { products: [], heroText: 'Kolekcija ubrzo stiže.' },
  })
}
console.log(APPLY ? 'primenjeno' : 'samo pregled')
process.exit(0)
