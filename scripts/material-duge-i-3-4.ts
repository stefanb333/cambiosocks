/**
 * Jednokratno (urađeno): materijal "80% pamuk, 17% poliamid, 3% lastik" za muške i ženske
 * duge i 3/4 čarape.
 * Pokretanje: [APPLY=1] node --env-file=<env> node_modules/payload/bin.js run scripts/material-duge-i-3-4.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

import { sockLength } from '@/lib/catalog/listing-shared'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
const MATERIAL = '80% pamuk, 17% poliamid, 3% lastik'

const all = await payload.find({
  collection: 'products',
  limit: 500,
  depth: 0,
  pagination: false,
  select: { title: true, productType: true, status: true, material: true, tags: true },
})
const tagsOf = (p: { tags?: unknown }) =>
  Array.isArray(p.tags) ? p.tags.map((t) => (typeof t === 'string' ? t : ((t as { tag?: string }).tag ?? ''))) : []

// Muške i ženske, duge (regularne) i 3/4: nazuvice i sport ne ulaze
const targets = all.docs.filter(
  (p) =>
    (p.productType === 'muske' || p.productType === 'zenske') &&
    ['regularne', '3-4'].includes(
      sockLength({ title: p.title, tags: tagsOf(p), productType: p.productType ?? null }),
    ),
)
console.log(`materijal za ${targets.length} proizvoda:`)
for (const p of targets) console.log(' ', p.id, p.status, String(p.productType), '|', p.material ?? '-', '|', p.title)

if (APPLY) {
  for (const p of targets)
    await payload.update({
      collection: 'products',
      id: p.id,
      context: { disableRevalidate: true, skipAggregateSync: true },
      data: { material: MATERIAL },
    })
}
console.log(APPLY ? 'gotovo' : 'samo pregled')
process.exit(0)
