/**
 * Privremeno: sa stranice "Nova godina" uklanja proizvode (ostaju u prodavnici i ostalim
 * kolekcijama). Kolekcija postaje ručna i prazna, pa stranica sama prikazuje poruku da
 * modeli stižu uskoro. Pravila automatske kolekcije ostaju sačuvana.
 * Vraćanje: u adminu kolekcije "Nova godina" -> "Proizvodi" -> "Automatski (po pravilima)",
 * i u polju "Tekst u zaglavlju" vratiti tekst koji ovde ispiše kao "tekst pre".
 * Posle primene pokrenuti scripts/revalidate.mjs ili sačuvati kolekciju u adminu.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/nova-godina-soon.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)

const collection = (
  await payload.find({
    collection: 'shop-collections',
    where: { slug: { equals: 'nova-godina' } },
    limit: 1,
    depth: 0,
  })
).docs[0]
if (!collection) throw new Error('nema kolekcije nova-godina')
console.log('način pre:', collection.type, '| izbor:', collection.match)
console.log('pravila:', (collection.rules ?? []).map((r) => `${r.field}=${r.value}`).join(', '))
console.log('ručno izabrani pre:', (collection.products ?? []).join(',') || 'nema')
console.log('tekst pre:', collection.heroText)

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
    data: { type: 'manual', products: [], heroText: 'Kolekcija ubrzo stiže.' },
  })
}
console.log(APPLY ? 'primenjeno' : 'samo pregled')
process.exit(0)
