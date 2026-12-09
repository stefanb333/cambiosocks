/**
 * Samo čitanje: spisak svih proizvoda (ID, status, tip, cena, veličine, tagovi, slug, naziv).
 * Pokretanje: node --env-file=<env> node_modules/payload/bin.js run scripts/catalog-list.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const { docs } = await payload.find({
  collection: 'products',
  pagination: false,
  depth: 0,
  sort: 'id',
})
for (const p of docs)
  console.log(
    [
      p.id,
      p.status,
      p.productType ?? '-',
      p.minPrice ?? '-',
      (p.sizeValues ?? []).join('/') || '-',
      (p.tags ?? []).join(',') || '-',
      p.colorGroup ?? '-',
      p.slug,
      p.title,
    ].join(' | '),
  )
const { docs: variants } = await payload.find({ collection: 'variants', pagination: false, depth: 0 })
const maxNp = Math.max(0, ...variants.map((v) => Number(/^CAM-NP-(\d+)-/.exec(v.sku ?? '')?.[1] ?? 0)))
console.log(`proizvoda: ${docs.length}, varijanti: ${variants.length}, poslednji CAM-NP broj: ${maxNp}`)
process.exit(0)
