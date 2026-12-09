import config from '@payload-config'
import { isTermo } from '@/lib/catalog/listing-shared'
import { mkdir, writeFile } from 'node:fs/promises'
import { createLocalReq, getPayload } from 'payload'

const APPLY = process.env.APPLY === '1'
const context = { disableRevalidate: true, skipAggregateSync: true }
const regular = '80% pamuk, 17% poliamid, 3% lastik'
const thermal = '80% pamuk, 18% likra, 2% elastan'
const payload = await getPayload({ config })

const [{ docs: products }, { docs: [collection] }] = await Promise.all([
  payload.find({ collection: 'products', where: { status: { equals: 'active' } }, depth: 0, pagination: false, sort: 'id' }),
  payload.find({ collection: 'shop-collections', where: { slug: { equals: 'sport-i-aktivne' } }, depth: 0, limit: 1 }),
])
if (!collection || collection.type !== 'manual') throw new Error('Sportska kolekcija nije pronađena.')

const id = <T extends { id: number }>(item: number | T) => typeof item === 'number' ? item : item.id
const members = new Set((collection.products ?? []).map(id))
const plans = products.filter((product) =>
  product.productType === 'sport' || (product.tags ?? []).includes('sport') ||
  members.has(product.id) || (product.collections ?? []).some((item) => id(item) === collection.id))
  .map((product) => ({
    product,
    material: isTermo({ title: product.title, tags: product.tags ?? [] }) ? thermal : regular,
  }))
const changes = plans.filter(({ product, material }) => product.material !== material)

console.log(APPLY ? 'PRIMENA' : 'PREGLED – bez upisa')
for (const { product, material } of plans) {
  console.log(`#${product.id} | ${product.slug} | ${product.title} | ${product.material ?? 'prazno'} → ${material}`)
}
console.log(`Aktivni sportski modeli: ${plans.length} | izmene: ${changes.length}`)
if (!APPLY || changes.length === 0) process.exit(0)

await mkdir('.data/backups', { recursive: true })
const backup = `.data/backups/sastav-sportskih-carapa-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
await writeFile(backup, JSON.stringify(changes.map(({ product }) => product), null, 2), { flag: 'wx' })
console.log('Rezervna kopija:', backup)

const transactionID = await payload.db.beginTransaction()
if (transactionID == null) throw new Error('Nije moguće otvoriti transakciju.')
try {
  const req = await createLocalReq({ req: { transactionID }, context: { ...context } }, payload)
  for (const { product, material } of changes) {
    const current = await payload.findByID({ collection: 'products', id: product.id, depth: 0, req })
    if (current.updatedAt !== product.updatedAt) throw new Error(`Proizvod je izmenjen u međuvremenu: ${product.title}`)
    const updated = await payload.update({
      collection: 'products', id: product.id, req, context: { ...context }, data: { material },
    })
    if (updated.material !== material) throw new Error(`Sastav nije upisan za ${product.title}.`)
  }
  await payload.db.commitTransaction(transactionID)
} catch (error) {
  await payload.db.rollbackTransaction(transactionID)
  throw error
}
console.log('Sastav sportskih modela je upisan.')
process.exit(0)
