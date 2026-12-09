import config from '@payload-config'
import { syncProductAggregates } from '@/lib/catalog/aggregates'
import { isTermo } from '@/lib/catalog/listing-shared'
import type { Media, Product, Variant } from '@/payload-types'
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createLocalReq, getPayload } from 'payload'

const APPLY = process.env.APPLY === '1'
const context = { disableRevalidate: true }
const transactionContext = { ...context, skipAggregateSync: true }
const termo = '80% pamuk, 18% likra, 2% elastan'
const regular = '80% pamuk, 17% poliamid, 3% lastik'
const women = ['37-41']
const men = ['41-45']
const both = ['37-41', '41-45']
const fourColors = [
  { value: 'Crna', swatch: '#0F0F0F' },
  { value: 'Teget', swatch: '#1F2A44' },
  { value: 'Bela', swatch: '#FFFFFF' },
  { value: 'Siva', swatch: '#CBCBCB' },
]

type Model = {
  time: string
  title: string
  slug: string
  type: NonNullable<Product['productType']>
  sizes: string[]
  colors: string
  motif: string
  tags: string[]
  pattern: NonNullable<Product['pattern']>
  variantPhoto?: string
  single?: boolean
}

const models: Model[] = [
  { time: '11.17.20', title: 'Ženske termo čarape sa mašnama, srcima i zvezdama', slug: 'zenske-termo-carape-masne-srca-zvezde', type: 'zenske', sizes: women, colors: 'prljavoroze, krem, crna i siva', motif: 'Mašne, srca, zvezde i tačkice na modelima sa preklopljenom manžetnom', tags: ['termo', 'masne', 'srca', 'zvezde'], pattern: ['graficki'] },
  { time: '11.17.21 (1)', title: 'Ženske termo čarape sa srcima', slug: 'zenske-termo-carape-sa-srcima', type: 'zenske', sizes: women, colors: 'bordo, roze, krem i bež', motif: 'Sitna i krupna srca na modelima sa preklopljenom manžetnom', tags: ['termo', 'srca'], pattern: ['graficki'] },
  { time: '11.17.21 (2)', title: 'Ženske termo čarape sa cvetićima i sitnim motivima', slug: 'zenske-termo-carape-cvetici-sitni-motivi', type: 'zenske', sizes: women, colors: 'bež, tamnobraon, krem i braon', motif: 'Cvetići i sitni motivi u zemljanim tonovima', tags: ['termo', 'cvetici'], pattern: ['priroda', 'graficki'] },
  { time: '11.17.21', title: 'Ženske termo čarape sa srcima, zvezdom i prugama', slug: 'zenske-termo-carape-srca-zvezda-pruge', type: 'zenske', sizes: women, colors: 'prljavoroze, siva i dve bež varijante', motif: 'Srca, zvezda i pruge na modelima sa preklopljenom manžetnom', tags: ['termo', 'srca', 'zvezde', 'pruge'], pattern: ['graficki', 'tacke-i-pruge'] },
  { time: '16.37.28', title: 'Sportske 3/4 termo čarape', slug: 'sportske-3-4-termo-carape', type: 'sport', sizes: both, colors: 'crna, teget, bela i siva', motif: 'Sportske termo čarape 3/4 visine sa rebrastom manžetnom', tags: ['3-4', 'termo'], pattern: ['jednobojni'], variantPhoto: 'Bela' },
  { time: '16.37.54', title: 'Sportske termo čarape', slug: 'sportske-termo-carape', type: 'sport', sizes: both, colors: 'crna, teget, bela i siva', motif: 'Duge sportske termo čarape sa rebrastom nogavicom', tags: ['duge', 'termo'], pattern: ['jednobojni'], variantPhoto: 'Crna' },
  { time: '17.53.31', title: 'Termo čarape sa rombovima', slug: 'termo-carape-sa-rombovima', type: 'muske', sizes: men, colors: 'crna, teget i braon', motif: 'Termo čarape sa kontrastnim rombovima na nogavici', tags: ['termo', 'rombovi'], pattern: ['graficki'] },
  { time: '17.57.17', title: 'Sportske nazuvice za patike sa jezičkom', slug: 'sportske-nazuvice-sa-jezickom-par', type: 'sport', sizes: both, colors: 'crna, teget, bela i siva', motif: 'Niske sportske nazuvice sa jezičkom iznad pete', tags: ['nazuvice'], pattern: ['jednobojni'], variantPhoto: 'Crna', single: true },
  { time: '18.12.57', title: 'Čarape na široke pruge', slug: 'muske-carape-na-siroke-pruge', type: 'muske', sizes: men, colors: 'crno-siva, teget-plava i braon-krem', motif: 'Široke kontrastne pruge duž čitave čarape', tags: ['pruge'], pattern: ['tacke-i-pruge'] },
  { time: '18.21.23', title: 'Čarape sa prugama na nogavici', slug: 'muske-carape-sa-prugama-na-nogavici', type: 'muske', sizes: men, colors: 'tamna sa sivim prugama, plava i sivozelena', motif: 'Tanke vodoravne pruge na nogavici i jednobojno stopalo', tags: ['pruge'], pattern: ['tacke-i-pruge'] },
  { time: '18.25.13', title: 'Čarape na tanke pruge', slug: 'muske-carape-na-tanke-pruge', type: 'muske', sizes: men, colors: 'tamna sa sivim prugama, plava i sivozelena', motif: 'Sitne pruge duž čarape, sa jednobojnom petom i prstima', tags: ['pruge'], pattern: ['tacke-i-pruge'] },
  { time: '18.37.19', title: 'Rebraste čarape', slug: 'zenske-rebraste-carape', type: 'zenske', sizes: women, colors: 'crna, sivobraon, krem i bež', motif: 'Uzdužna rebra od stopala do vrha nogavice', tags: ['rebraste'], pattern: ['jednobojni'] },
  { time: '18.42.54', title: 'Ženske čarape sa tačkastim srcem', slug: 'zenske-carape-sa-tackastim-srcem', type: 'zenske', sizes: women, colors: 'tamna, braon, bež i bela', motif: 'Malo srce od kontrastnih tačkica na nogavici', tags: ['srca'], pattern: ['graficki'] },
  { time: '18.46.22', title: 'Ženske čarape sa tačkastom mašnom', slug: 'zenske-carape-sa-tackastom-masnom', type: 'zenske', sizes: women, colors: 'teget, bela, bež i crna', motif: 'Mašna od sitnih tačkica ispod manžetne', tags: ['masna'], pattern: ['graficki'] },
  { time: '18.51.15', title: 'Ženske čarape sa cvetićem i tačkicama', slug: 'zenske-carape-sa-cveticem-i-tackicama', type: 'zenske', sizes: women, colors: 'bež, krem, crna i siva', motif: 'Sitne tačkice, cvetić na nogavici i kontrastna ivica', tags: ['cvetici', 'tackice'], pattern: ['priroda', 'tacke-i-pruge'] },
]

const photoUpdates = [
  { slug: 'klasicne-zenske-termo-carape-12-pari', time: '17.53.09', sizes: both },
  { slug: 'klasicne-crne-muske-carape-12-pari', time: '18.06.54', sizes: both },
  { slug: 'muske-carape-sa-rombovima-12-pari', time: '18.34.34', sizes: men },
]
const sportPlacements = [
  { slug: 'sportske-3-4-termo-carape-12-pari', after: 21 },
  { slug: 'sportske-termo-carape-12-pari', after: 24 },
  { slug: 'sportske-nazuvice-sa-jezickom-par', after: 23 },
]

const richText = (...paragraphs: string[]): NonNullable<Product['description']> => ({
  root: {
    type: 'root', direction: 'ltr', format: '', indent: 0, version: 1,
    children: paragraphs.map((value) => ({
      type: 'paragraph', direction: 'ltr', format: '', indent: 0, version: 1,
      children: [{ type: 'text', text: value, format: 0, mode: 'normal', style: '', detail: 0, version: 1 }],
    })),
  },
})

const filePath = (time: string) =>
  path.resolve('scripts/assets/novi-proizvodi', `WhatsApp Image 2026-12-07 at ${time}.jpeg`)
const slugOf = (model: Model) => model.single ? model.slug : `${model.slug}-12-pari`
const priceOf = (model: Model) =>
  model.tags.includes('termo') ? 2699 : model.tags.includes('nazuvice') ? 1399 : model.tags.includes('3-4') ? 1599 : 1799
const materialOf = (model: Model) =>
  model.tags.includes('termo') ? termo : model.type === 'sport' ? undefined : regular
const relationId = <T extends { id: number }>(value: number | T) => typeof value === 'number' ? value : value.id
const skuNumber = (v: Variant) => Number(/^CAM-NP-(\d+)-/.exec(v.sku ?? '')?.[1] ?? 0)

const payload = await getPayload({ config })
const { docs: products } = await payload.find({ collection: 'products', pagination: false, depth: 0 })
const { docs: variants } = await payload.find({ collection: 'variants', pagination: false, depth: 0 })
const sportCollection = await payload.findByID({ collection: 'shop-collections', id: 4, depth: 0 })
if (sportCollection.slug !== 'sport-i-aktivne' || sportCollection.type !== 'manual') {
  throw new Error('Sportska kolekcija više ne odgovara uputstvu.')
}

async function stored(doc: Media) {
  const urls = [doc.url, ...Object.values(doc.sizes ?? {}).map((size) => size?.url)]
  if (!doc.url?.startsWith('https://')) return false
  for (const url of urls) {
    if (url?.startsWith('https://') && !(await fetch(url, { method: 'HEAD' })).ok) return false
  }
  return true
}

async function media(time: string, title: string) {
  const filename = filePath(time)
  const data = await readFile(filename)
  const storageName = `cambio-2026-12-07-${time.replace(/[^0-9]+/g, '-').replace(/-$/, '')}.jpeg`
  const file = { name: storageName, data, mimetype: 'image/jpeg', size: data.length }
  const alt = `${title.trim()}, fotografija modela ${time}`
  const { docs: [existing] } = await payload.find({ collection: 'media', where: { alt: { equals: alt } }, limit: 1, depth: 0 })
  // Payload dodaje podatke o trenutnoj datoteci u kontekst zahteva.
  let doc = existing ?? await payload.create({
    collection: 'media', context: { ...context }, data: { alt }, file: { ...file },
  })
  for (let attempt = 0; attempt < 4; attempt++) {
    if (await stored(doc)) return doc
    if (attempt === 3) break
    doc = await payload.update({
      collection: 'media', id: doc.id, context: { ...context }, data: {}, file: { ...file },
    })
    await new Promise((resolve) => setTimeout(resolve, 3000))
  }
  throw new Error(`Slika nije dostupna u S3: ${path.basename(filename)}`)
}

const photoPlans = photoUpdates.map((change) => {
  const product = products.find((item) => item.slug === change.slug && item.status === 'active')
  if (!product) throw new Error(`Nedostaje aktivni proizvod: ${change.slug}`)
  const own = variants.filter((variant) => relationId(variant.product) === product.id)
  const options = (product.options ?? []).map((option) => option.kind === 'size'
    ? { ...option, values: (option.values ?? []).filter((item) => change.sizes.includes(item.value)) }
    : option)
  if (!change.sizes.every((size) => options.some((option) => option.kind === 'size' && option.values?.some((item) => item.value === size)) &&
    own.some((variant) => variant.option1 === size))) {
    throw new Error(`Nedostaju tražene opcije ili varijante za ${product.title}`)
  }
  const unavailable = own.filter((variant) => !change.sizes.includes(variant.option1 ?? '') &&
    (variant.trackInventory === false || variant.allowBackorder || (variant.stock ?? 0) > 0))
  return { ...change, product, options, unavailable }
})
const thermoProducts = products.filter((product) => isTermo({ title: product.title, tags: product.tags ?? [] }))
const thermoChanges = thermoProducts.filter((product) =>
  product.material !== termo || !product.tags?.includes('termo') || product.cardTag !== 'Termo' || product.hideCardTag)

await Promise.all([...models, ...photoUpdates].map(({ time }) => access(filePath(time))))
if (new Set(models.map(slugOf)).size !== models.length) throw new Error('Ponovljeni slug u planu.')
let nextNumber = Math.max(0, ...variants.map(skuNumber))
const newPlans = models.map((model) => {
  const slug = slugOf(model)
  const existing = products.find((product) => product.slug === slug)
  return { model, slug, existing, number: existing ? undefined : ++nextNumber }
})

console.log(APPLY ? 'PRIMENA' : 'PREGLED — bez upisa u CMS')
for (const { model, slug, existing, number } of newPlans) {
  const count = model.sizes.length * (model.variantPhoto ? fourColors.length : 1)
  console.log(`${existing ? 'POSTOJI' : 'NOVO'} | ${model.time} | ${model.title} | ${priceOf(model)} RSD | ${model.sizes.join(', ')} | ${model.colors} | ${model.single ? 'par' : '12 pari'} | ${materialOf(model) ?? 'sastav prazno'} | ${count} var. | ${number ?? '-'} | ${slug}`)
}
for (const { product, time, sizes, unavailable } of photoPlans) {
  console.log(`FOTO | #${product.id} ${product.title} | ${time} | ${sizes.join(', ')} | isključi varijante: ${unavailable.map((v) => v.option1).join(', ') || '-'}`)
}
for (const product of thermoChanges) {
  console.log(`TERMO | #${product.id} ${product.title} | ${product.material ?? 'prazno'} -> ${termo} | tag termo, oznaka Termo`)
}
console.log(`SPORT | #4 ${sportCollection.slug} | ${models.filter((model) => model.type === 'sport').map((m) => m.title).join(', ')}`)

if (!APPLY) process.exit(0)
if (!process.env.S3_BUCKET) throw new Error('Nije podešeno S3 skladište.')

const targetIds = new Set([
  ...thermoChanges.map((p) => p.id),
  ...photoPlans.map(({ product }) => product.id),
  ...newPlans.flatMap(({ existing, model }) => existing && model.variantPhoto ? [existing.id] : []),
])
await mkdir('.data/backups', { recursive: true })
const backup = `.data/backups/novi-proizvodi-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
await writeFile(backup, JSON.stringify({
  products: products.filter(({ id }) => targetIds.has(id)),
  variants: variants.filter((v) => targetIds.has(relationId(v.product))),
  sportCollection,
}, null, 2), { flag: 'wx' })
console.log('Rezervna kopija:', backup)

async function inTransaction(run: (req: Awaited<ReturnType<typeof createLocalReq>>) => Promise<void>) {
  const transactionID = await payload.db.beginTransaction()
  if (transactionID == null) throw new Error('Nije moguće otvoriti transakciju.')
  try {
    const req = await createLocalReq({ req: { transactionID }, context }, payload)
    await run(req)
    await payload.db.commitTransaction(transactionID)
  } catch (error) {
    await payload.db.rollbackTransaction(transactionID)
    throw error
  }
}

for (const { model, slug, existing, number } of newPlans) {
  if (existing || number == null) continue
  const photo = await media(model.time, model.title)
  const price = priceOf(model)
  const options: Product['options'] = [
    { name: 'Veličina', kind: 'size', values: model.sizes.map((value) => ({ value })) },
  ]
  if (model.variantPhoto) options.push({ name: 'Boja', kind: 'color', values: fourColors })
  const saleUnit = model.single ? 'Cena je za jedan par' : 'U pakovanju je 12 pari iste veličine'
  const colors = model.variantPhoto ? 'Boje na izbor' : 'Boje'
  const isThermal = model.tags.includes('termo')
  const short = `${model.motif}.`
  await inTransaction(async (req) => {
    const product = await payload.create({
      collection: 'products', req, context: transactionContext,
      data: {
        title: model.title, slug, status: 'active', shortDescription: short,
        description: richText(short, `${saleUnit}. ${colors}: ${model.colors}.`),
        features: [saleUnit, `${colors}: ${model.colors}`].map((text) => ({ text })),
        material: materialOf(model),
        gallery: [{ image: photo.id }],
        productType: model.type, brand: 'Cambio',
        tags: [model.type, ...model.tags, ...(model.single ? ['par'] : ['paket', '12-pari'])],
        cardTag: isThermal ? 'Termo' : undefined, hideCardTag: false,
        category: model.single ? ['odrasli'] : ['odrasli', 'paketi'], pattern: model.pattern,
        defaultPrice: price, options,
        seo: { title: model.title, description: `${short} ${model.single ? '' : 'Pakovanje od 12 pari. '}Dostava za 2 do 5 radnih dana.` },
      },
    })
    let position = 0
    const colorOrder = model.variantPhoto
      ? [model.variantPhoto, ...fourColors.map(({ value }) => value).filter((value) => value !== model.variantPhoto)]
      : [undefined]
    for (const color of colorOrder) {
      for (const size of model.sizes) {
        const colorSku = color ? `${color.toUpperCase()}-` : ''
        await payload.create({
          collection: 'variants', req, context: transactionContext,
          data: {
            product: product.id, option1: size, option2: color,
            sku: `CAM-NP-${number}-${colorSku}${size.replace('-', '')}`,
            price, stock: 100, trackInventory: true, allowBackorder: false, position: position++,
            image: color && color === model.variantPhoto ? photo.id : undefined,
          },
        })
      }
    }
  })
  console.log('Upisan:', slug)
}

for (const { product, time, options, unavailable } of photoPlans) {
  const photo = await media(time, product.title)
  const firstImage = product.gallery?.[0]?.image
  if (firstImage && relationId(firstImage) === photo.id && !unavailable.length &&
    JSON.stringify(options) === JSON.stringify(product.options ?? [])) continue
  await inTransaction(async (req) => {
    const current = await payload.findByID({ collection: 'products', id: product.id, depth: 0, req })
    if (current.updatedAt !== product.updatedAt) throw new Error(`Proizvod je promenjen tokom unosa: ${product.title}`)
    await payload.update({
      collection: 'products', id: current.id, req, context: transactionContext,
      data: {
        gallery: [{ image: photo.id }, ...(current.gallery ?? []).filter(({ image }) => relationId(image) !== photo.id)],
        options,
      },
    })
    for (const variant of unavailable) {
      const currentVariant = await payload.findByID({ collection: 'variants', id: variant.id, depth: 0, req })
      if (currentVariant.updatedAt !== variant.updatedAt) throw new Error(`Varijanta je promenjena tokom unosa: ${variant.sku}`)
      await payload.update({
        collection: 'variants', id: variant.id, req, context: transactionContext,
        data: { stock: 0, trackInventory: true, allowBackorder: false },
      })
    }
  })
  console.log('Ažurirane slika i veličine:', product.slug)
}

for (const product of thermoChanges) {
  const current = await payload.findByID({ collection: 'products', id: product.id, depth: 0 })
  if (!isTermo({ title: current.title, tags: current.tags ?? [] })) continue
  await payload.update({
    collection: 'products', id: current.id, context: { ...context, skipAggregateSync: true },
    data: {
      material: termo, tags: [...new Set([...(current.tags ?? []), 'termo'])],
      cardTag: 'Termo', hideCardTag: false,
    },
  })
}

// Preračunavanje koristi poseban zahtev nakon potvrde transakcija sa varijantama.
const expectedSizes = new Map([
  ...models.map((model) => [slugOf(model), model.sizes] as const),
  ...photoUpdates.map((change) => [change.slug, change.sizes] as const),
])
const { docs: published } = await payload.find({
  collection: 'products', pagination: false, depth: 0,
  where: { slug: { in: [...expectedSizes.keys()] } },
})
if (published.length !== expectedSizes.size) throw new Error('Nedostaje planirani proizvod.')
for (const { model, existing } of newPlans) {
  if (!existing || !model.variantPhoto) continue
  const own = variants.filter((variant) => relationId(variant.product) === existing.id)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
  if (!own.length || own[0].option2 === model.variantPhoto) continue
  const sorted = [
    ...own.filter((variant) => variant.option2 === model.variantPhoto),
    ...own.filter((variant) => variant.option2 !== model.variantPhoto),
  ]
  await inTransaction(async (req) => {
    for (const [position, variant] of sorted.entries()) {
      if (variant.position === position) continue
      const current = await payload.findByID({ collection: 'variants', id: variant.id, depth: 0, req })
      if (current.updatedAt !== variant.updatedAt) throw new Error(`Varijanta je promenjena: ${variant.sku}`)
      await payload.update({
        collection: 'variants', id: variant.id, req, context: transactionContext, data: { position },
      })
    }
  })
  console.log('Prva boja prati glavnu fotografiju:', existing.slug)
}
for (const product of published) {
  const expected = expectedSizes.get(product.slug ?? '') ?? []
  const correct = (item: Product) => item.available && item.minPrice != null &&
    JSON.stringify([...(item.sizeValues ?? [])].sort()) === JSON.stringify([...expected].sort())
  if (correct(product)) continue
  const req = await createLocalReq({ context: { ...context } }, payload)
  await syncProductAggregates(payload, product.id, req)
  const after = await payload.findByID({ collection: 'products', id: product.id, depth: 0 })
  if (!correct(after)) throw new Error(`Cena, dostupnost ili veličine nisu osvežene: ${product.slug}`)
  console.log('Osvežene varijante:', product.slug)
}

const sports = await payload.find({
  collection: 'products', pagination: false, depth: 0,
  where: { slug: { in: models.filter((model) => model.type === 'sport').map(slugOf) } },
})
const currentSport = await payload.findByID({ collection: 'shop-collections', id: sportCollection.id, depth: 0 })
if (currentSport.slug !== sportCollection.slug || currentSport.type !== 'manual') throw new Error('Sportska kolekcija je promenjena.')
const ordered = (currentSport.products ?? []).map(relationId)
const initialLength = ordered.length
for (const { slug, after } of sportPlacements) {
  const product = sports.docs.find((item) => item.slug === slug)
  if (!product || ordered.includes(product.id)) continue
  const index = ordered.indexOf(after)
  ordered.splice(index < 0 ? ordered.length : index + 1, 0, product.id)
}
if (ordered.length !== initialLength) {
  await payload.update({
    collection: 'shop-collections', id: currentSport.id, context,
    data: { products: ordered },
  })
}
console.log('Primena završena.')
process.exit(0)
