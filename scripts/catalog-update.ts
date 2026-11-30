/**
 * Jednokratno: novi nazivi, opisi i SEO tekstovi proizvoda (scripts/data/catalog-texts.ts) i veličine
 * 37-41, 41-45 i 47-50 za svaki proizvod i boju (izraženo ženski modeli samo 37-41). Nove varijante preuzimaju cenu, zalihu i podešavanja
 * postojeće varijante iste boje. Slugovi (adrese) se ne menjaju. Pre izmene pravi rezervnu kopiju u
 * .data/backups. Ponovno pokretanje ne pravi duple varijante.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/catalog-update.ts
 */
import config from '@payload-config'
import { mkdir, writeFile } from 'node:fs/promises'
import { getPayload } from 'payload'
import { ONLY_SMALL, TEXTS, type ProductText } from './data/catalog-texts'
import type { Product, Variant } from '@/payload-types'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
const SIZES = ['37-41', '41-45', '47-50']
const sizesFor = (id: number) => (ONLY_SMALL.has(id) ? SIZES.slice(0, 1) : SIZES)
// Svaki poziv dobija nov objekat: Payload u njega upisuje svoje oznake
const context = () => ({ disableRevalidate: true, skipAggregateSync: false })

const size = (v?: string | null) => (v ?? '').replace(/[–—]/g, '-').replace(/\s/g, '')
const isSize = (v?: string | null) => /^\d{2}-\d{2}$/.test(size(v)) || /pakovanje/i.test(v ?? '')

const node = (type: string, children: unknown[], extra: object = {}) => ({
  type,
  format: '' as const,
  indent: 0,
  version: 1,
  direction: 'ltr' as const,
  children,
  ...extra,
})
const text = (value: string) => ({
  type: 'text',
  text: value,
  mode: 'normal',
  style: '',
  detail: 0,
  format: 0,
  version: 1,
})

// Tačke ispod opisa (polje "Oznake u opisu", najviše 6). Veličine kupac vidi u izboru veličine.
const bullets = (p: ProductText) =>
  [
    p.pack ? 'U pakovanju je 12 pari iste veličine' : 'Cena je za jedan par',
    ...(p.c ? [p.c] : []),
    ...(p.f ?? []),
  ].map((value) => ({ text: value }))

const richText = (p: ProductText) => ({
  root: node('root', [
    node('paragraph', [text(`${p.d} Pravimo ih u našoj fabrici u Novom Pazaru od 1995.`)], {
      textFormat: 0,
      textStyle: '',
    }),
  ]),
})

const seoDescription = (p: ProductText) => {
  const parts = [p.s, p.pack ? 'Pakovanje od 12 pari.' : '', 'Dostava za 2 do 5 radnih dana.']
  return parts.filter(Boolean).join(' ')
}

const products = (await payload.find({ collection: 'products', pagination: false, depth: 0 }))
  .docs as Product[]
const variants = (await payload.find({ collection: 'variants', pagination: false, depth: 0 }))
  .docs as Variant[]

const titles = Object.values(TEXTS).map((t) => t.t)
if (new Set(titles).size !== titles.length) throw new Error('dupli nazivi')
for (const [id, t] of Object.entries(TEXTS))
  if (/mušk|12 pari/i.test(t.t) || /žensk/i.test(t.t) !== ONLY_SMALL.has(Number(id)))
    throw new Error('neispravan naziv: ' + t.t)
const long = Object.values(TEXTS).filter((t) => bullets(t).length > 6)
if (long.length) throw new Error('previše tačaka: ' + long.map((t) => t.t).join(', '))
const unknown = products.filter((p) => !TEXTS[p.id])
console.log('proizvoda', products.length, '| varijanti', variants.length)
if (unknown.length)
  console.log(
    'bez novog teksta:',
    unknown.map((p) => `${p.id} ${p.title}`),
  )

if (APPLY) {
  await mkdir('.data/backups', { recursive: true })
  const file = `.data/backups/catalog-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
  await writeFile(file, JSON.stringify({ products, variants }))
  console.log('rezervna kopija', file)
}

const skus = new Set(variants.map((v) => v.sku).filter(Boolean))
let created = 0
let renamed = 0

for (const product of products) {
  const copy = TEXTS[product.id]
  if (!copy) continue
  const own = variants.filter((v) => v.product === product.id)
  const sizes = sizesFor(product.id)
  if (own.some((v) => /^\d/.test(size(v.option1)) && !sizes.includes(size(v.option1))))
    throw new Error(`proizvod ${product.id}: postoji varijanta van veličina ${sizes.join(', ')}`)

  // Opcije: "Veličina" sa tri vrednosti ide prva (option1), ostale (boja) ostaju
  const options = product.options ?? []
  const sizeIndex = options.findIndex(
    (o) => o.kind === 'size' || o.values?.some((v) => isSize(v.value)),
  )
  if (sizeIndex > 0) throw new Error(`proizvod ${product.id}: veličina nije prva opcija`)
  if (sizeIndex < 0 && options.length) throw new Error(`proizvod ${product.id}: nema veličinu`)
  const old = options[0]?.values ?? []
  const values = sizes.map((s) => {
    const found = old.find((v) => size(v.value) === s)
    return found ? { ...found, value: s } : { value: s }
  })
  const nextOptions = [
    { ...options[0], name: 'Veličina', kind: 'size' as const, values },
    ...options.slice(1),
  ]

  // Grupe po ostalim opcijama (boja): svaka dobija sve tri veličine
  const groups = new Map<string, Variant[]>()
  for (const v of own) {
    const key = JSON.stringify([v.option2 ?? null, v.option3 ?? null])
    groups.set(key, [...(groups.get(key) ?? []), v])
  }
  const plan: { id?: number; size: string; base: Variant }[] = []
  for (const group of groups.values()) {
    const bySize = new Map<string, Variant>()
    for (const v of group) {
      // "Pakovanje od 12 pari" (bez veličine) postaje 37-41 ili 41-45 prema tipu proizvoda
      const s = SIZES.includes(size(v.option1))
        ? size(v.option1)
        : product.productType === 'zenske'
          ? '37-41'
          : '41-45'
      if (!SIZES.includes(size(v.option1)) && !/pakovanje/i.test(v.option1 ?? ''))
        throw new Error(`proizvod ${product.id}: nepoznata veličina ${v.option1}`)
      if (bySize.has(s)) throw new Error(`proizvod ${product.id}: dupla varijanta ${s}`)
      bySize.set(s, v)
    }
    const base = bySize.values().next().value!
    for (const s of sizes)
      plan.push({ id: bySize.get(s)?.id, size: s, base: bySize.get(s) ?? base })
  }
  const missing = plan.filter((p) => !p.id)
  console.log(`#${product.id} ${product.title}  ->  ${copy.t} | novih varijanti ${missing.length}`)
  created += missing.length
  renamed++
  if (!APPLY) continue

  await payload.update({
    collection: 'products',
    id: product.id,
    context: context(),
    data: {
      title: copy.t,
      shortDescription: copy.s,
      description: richText(copy),
      features: bullets(copy),
      options: nextOptions,
      seo: { ...product.seo, title: copy.t, description: seoDescription(copy) },
    } as never,
  })

  let position = 0
  for (const item of plan) {
    if (item.id) {
      // Ponovno čuvanje osvežava i naziv varijante (sadrži naziv proizvoda)
      await payload.update({
        collection: 'variants',
        id: item.id,
        context: context(),
        data: { option1: item.size, position: position++ },
      })
      continue
    }
    const b = item.base
    let sku = b.sku
      ? `${b.sku.replace(/-(3741|4145|4750)(?=$|-)/, '')}-${item.size.replace('-', '')}`
      : null
    for (let n = 2; sku && skus.has(sku); n++) sku = `${sku.replace(/-v\d+$/, '')}-v${n}`
    if (sku) skus.add(sku)
    await payload.create({
      collection: 'variants',
      context: context(),
      data: {
        product: product.id,
        option1: item.size,
        option2: b.option2,
        option3: b.option3,
        price: b.price,
        compareAtPrice: b.compareAtPrice,
        sku,
        stock: b.stock,
        trackInventory: b.trackInventory,
        allowBackorder: b.allowBackorder,
        image: b.image as number | null,
        weight: b.weight,
        position: position++,
      },
    })
  }
}
console.log('proizvoda', renamed, '| novih varijanti', created)
console.log(APPLY ? 'primenjeno' : 'samo pregled')
process.exit(0)
