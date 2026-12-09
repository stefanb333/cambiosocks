import config from '@payload-config'
import { mkdir, writeFile } from 'node:fs/promises'
import { createLocalReq, getPayload } from 'payload'

const APPLY = process.env.APPLY === '1'
const context = { disableRevalidate: true, skipAggregateSync: true }
const pairs = [
  {
    collection: 'zenske-carape',
    type: 'zenske',
    earlier: 'klasicne-zenske-termo-carape-12-pari',
    later: 'zenske-termo-carape-sa-masnicama-paket-od-12-pari',
  },
  {
    collection: 'muske-carape',
    type: 'muske',
    earlier: 'klasicne-teget-muske-carape-12-pari',
    later: 'muske-carape-sa-rombovima-12-pari',
  },
] as const
const only = process.env.CAMBIO_SWAP_COLLECTION
const selected = only ? pairs.filter(({ collection }) => collection === only) : pairs
if (!selected.length) throw new Error('Nepoznata kolekcija.')

const payload = await getPayload({ config })
const [{ docs: products }, { docs: collections }] = await Promise.all([
  payload.find({ collection: 'products', where: { status: { equals: 'active' } }, pagination: false, depth: 0, sort: '-createdAt' }),
  payload.find({
    collection: 'shop-collections', where: { slug: { in: selected.map(({ collection }) => collection) } },
    pagination: false, depth: 0,
  }),
])
const hasTag = (product: (typeof products)[number], match: RegExp) =>
  match.test(`${product.title} ${(product.tags ?? []).join(' ')}`)

console.log(APPLY ? 'PRIMENA' : 'PREGLED – bez upisa')
const changes = selected.flatMap(({ collection, type, earlier, later }) => {
  const category = collections.find((item) => item.slug === collection)
  if (!category || category.type !== 'automatic' || (category.defaultSort ?? 'featured') !== 'featured' ||
    category.rules?.length !== 1 || category.rules[0].field !== 'productType' || category.rules[0].value !== type) {
    throw new Error(`Kolekcija ima neočekivana pravila redosleda: ${collection}.`)
  }
  const matching = products.filter((item) => item.productType === type)
  const medical = products.filter((item) => item.productType !== type && hasTag(item, /medicinsk/i))
  const source = [...matching, ...medical]
  const ordered = [...source.filter((item) => hasTag(item, /termo/i)), ...source.filter((item) => !hasTag(item, /termo/i))]
  const firstIndex = ordered.findIndex((item) => item.slug === earlier)
  const secondIndex = ordered.findIndex((item) => item.slug === later)
  const first = ordered[firstIndex]
  const second = ordered[secondIndex]
  if (!first || !second || first.createdAt === second.createdAt ||
    hasTag(first, /termo/i) !== hasTag(second, /termo/i)) {
    throw new Error(`Par ne može da se zameni: ${collection}. ${JSON.stringify(
      products.filter((item) => item.slug === earlier || item.slug === later)
        .map(({ title, slug, createdAt, productType, tags }) => ({ title, slug, createdAt, productType, tags })),
    )}`)
  }
  if (firstIndex > secondIndex) {
    console.log(`${collection} | već zamenjeno: ${second.title} (${secondIndex + 1}), ${first.title} (${firstIndex + 1})`)
    return []
  }
  console.log(`${collection} | ${first.title} (${firstIndex + 1} → ${secondIndex + 1}) ↔ ${second.title} (${secondIndex + 1} → ${firstIndex + 1})`)
  return [{ product: first, createdAt: second.createdAt }, { product: second, createdAt: first.createdAt }]
})

if (!APPLY || changes.length === 0) process.exit(0)
await mkdir('.data/backups', { recursive: true })
const backup = `.data/backups/redosled-proizvoda-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
await writeFile(backup, JSON.stringify(changes.map(({ product }) => product), null, 2), { flag: 'wx' })
console.log('Rezervna kopija:', backup)

const transactionID = await payload.db.beginTransaction()
if (transactionID == null) throw new Error('Nije moguće otvoriti transakciju.')
try {
  const req = await createLocalReq({ req: { transactionID }, context: { ...context } }, payload)
  for (const { product, createdAt } of changes) {
    const current = await payload.findByID({ collection: 'products', id: product.id, depth: 0, req })
    if (current.updatedAt !== product.updatedAt) throw new Error(`Proizvod je izmenjen u međuvremenu: ${product.title}`)
    const updated = await payload.update({
      collection: 'products', id: product.id, req, context: { ...context }, data: { createdAt },
    })
    if (updated.createdAt !== createdAt) throw new Error(`Redosled nije upisan: ${product.title}`)
  }
  await payload.db.commitTransaction(transactionID)
} catch (error) {
  await payload.db.rollbackTransaction(transactionID)
  throw error
}
console.log('Mesta proizvoda su zamenjena.')
process.exit(0)
