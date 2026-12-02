/**
 * Jednokratno: nove fotografije na modelima 42 i 55 (nove boje) i pet novih ženskih modela (zebra, cvet,
 * krupni leopard, sjajno srce, pruge sa srcem). Pre izmene pravi kopiju u .data/backups.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/catalog-slike-2.ts
 */
import config from '@payload-config'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'
import type { Media, Product, Variant } from '@/payload-types'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
const context = () => ({ disableRevalidate: true })
const variantContext = () => ({ disableRevalidate: true, skipAggregateSync: false })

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
const richTextRaw = (...paragraphs: string[]) => ({
  root: node(
    'root',
    paragraphs.map((p) => node('paragraph', [text(p)], { textFormat: 0, textStyle: '' })),
  ),
})
const richText = (...paragraphs: string[]) => richTextRaw(...paragraphs) as never
type Rich = { root: { children: unknown[] } }
const plain = (n: unknown): string => {
  const x = n as { text?: string; children?: unknown[] }
  return x.text ?? (x.children ?? []).map(plain).join('')
}
const paragraphs = (p: Product) => (p.description as never as Rich).root.children.map(plain)

const stored = async (doc: Media) => {
  if (!process.env.S3_BUCKET) return true
  const urls = [doc.url, ...Object.values(doc.sizes ?? {}).map((s) => s?.url)]
  for (const url of urls)
    if (url?.startsWith('http') && !(await fetch(url, { method: 'HEAD' })).ok) return false
  return true
}
const media = async (file: string, alt: string) => {
  const data = await readFile(path.resolve('scripts/assets/zenske-nove', file))
  const upload = { name: file, data, mimetype: 'image/jpeg', size: data.length }
  const found = await payload.find({
    collection: 'media',
    where: { alt: { equals: alt } },
    limit: 1,
    depth: 0,
  })
  let doc =
    found.docs[0] ??
    (await payload.create({ collection: 'media', data: { alt }, file: upload, context: context() }))
  for (let attempt = 1; !(await stored(doc)); attempt++) {
    if (attempt > 3) throw new Error('slika nije stigla u skladište: ' + file)
    doc = await payload.update({
      collection: 'media',
      id: doc.id,
      data: {},
      file: upload,
      context: context(),
    })
    await new Promise((resolve) => setTimeout(resolve, 3000))
  }
  return doc
}

const products = (await payload.find({ collection: 'products', pagination: false, depth: 0 }))
  .docs as Product[]
const variants = (await payload.find({ collection: 'variants', pagination: false, depth: 0 }))
  .docs as Variant[]
const byId = (id: number) => {
  const p = products.find((x) => x.id === id)
  if (!p) throw new Error('nema proizvoda ' + id)
  return p
}

if (APPLY) {
  await mkdir('.data/backups', { recursive: true })
  const file = `.data/backups/catalog-slike-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
  await writeFile(file, JSON.stringify({ products, variants }))
  console.log('rezervna kopija', file)
}

// ---------- 1. Nove fotografije i boje postojećih modela ----------
const PHOTOS = [
  {
    id: 42,
    file: 'siroke-pruge-nove-boje.jpg',
    alt: 'Čarape na široke pruge u četiri boje, studijska fotografija',
    colors: 'siva, crna, bež i teget',
  },
  {
    id: 55,
    file: 'masnica-tackice-nove-boje.jpg',
    alt: 'Ženske čarape sa mašnicom i tačkicama u četiri boje, studijska fotografija',
    colors: 'braon, krem, maslinasta i bež',
  },
]
for (const ph of PHOTOS) {
  const p = byId(ph.id)
  const oldLine = (p.features ?? []).find((f) => /^Boje:/.test(f.text))?.text ?? ''
  const oldList = oldLine.replace(/^Boje:\s*/, '')
  console.log(`#${p.id} ${p.title}: nova slika, boje: ${oldList} -> ${ph.colors}`)
  if (!APPLY) continue
  const doc = await media(ph.file, ph.alt)
  const rest = (p.gallery ?? []).slice(1).map((g) => ({ image: g.image }))
  await payload.update({
    collection: 'products',
    id: p.id,
    context: context(),
    data: {
      gallery: [{ image: doc.id }, ...rest],
      features: (p.features ?? []).map((f) => ({ text: f.text.replace(oldList, ph.colors) })),
      description: richText(...paragraphs(p).map((t) => t.replace(oldList, ph.colors))),
    } as never,
  })
}

// ---------- 2. Novi proizvodi ----------
const PRICE_W = 1699
const top = byId(52)
let skuNo = Math.max(
  0,
  ...variants.map((v) => Number(/^CAM-NP-(\d+)-/.exec(v.sku ?? '')?.[1] ?? 0)),
)
let seq = 11 // prethodnih 11 novih već stoji iza proizvoda 60 i 52
const stamp = () => new Date(new Date(top.createdAt).getTime() - ++seq * 1000).toISOString()

type NewPack = {
  file: string
  alt: string
  title: string
  slug: string
  short: string
  d: string
  colors: string
  extra: string[]
  tags: string[]
  pattern: string[]
}
const NEW: NewPack[] = [
  {
    file: 'zebra.jpg',
    alt: 'Ženske čarape sa zebrastim dezenom u četiri boje, studijska fotografija',
    title: 'Ženske čarape sa zebrastim dezenom',
    slug: 'zenske-carape-sa-zebrastim-dezenom-12-pari',
    short: 'Zebrasti dezen u neutralnim tonovima.',
    d: 'Divlje, ali tiho. Zebrasti dezen u neutralnim tonovima koji se lako slaže uz sve.',
    colors: 'bež, crna, siva i bela',
    extra: [],
    tags: ['zenske', 'zebra', 'paket', '12-pari'],
    pattern: ['graficki', 'zivotinje'],
  },
  {
    file: 'cvet.jpg',
    alt: 'Ženske čarape sa malim cvetom u četiri boje, studijska fotografija',
    title: 'Ženske čarape sa malim cvetom',
    slug: 'zenske-carape-sa-malim-cvetom-12-pari',
    short: 'Jedan mali cvet na nogavici.',
    d: 'Jedan mali cvet, sasvim dovoljno. Nežan detalj na čarapama u mirnim, dubokim bojama.',
    colors: 'siva, crna, krem i braon',
    extra: ['Mali cvet na nogavici'],
    tags: ['zenske', 'cvet', 'paket', '12-pari'],
    pattern: ['graficki', 'priroda'],
  },
  {
    file: 'leopard-krupni.jpg',
    alt: 'Ženske čarape sa krupnim leopard dezenom u četiri boje, studijska fotografija',
    title: 'Ženske čarape sa krupnim leopard dezenom',
    slug: 'zenske-carape-sa-krupnim-leopard-dezenom-12-pari',
    short: 'Krupan leopard dezen preko cele nogavice.',
    d: 'Leopard u velikom izdanju. Krupan dezen preko cele nogavice u tonovima koji se lako kombinuju.',
    colors: 'siva, crna, krem i braon',
    extra: [],
    tags: ['zenske', 'leopard', 'paket', '12-pari'],
    pattern: ['graficki', 'zivotinje'],
  },
  {
    file: 'srce-metalik.jpg',
    alt: 'Ženske čarape sa srcem i sjajnom ivicom u četiri boje, studijska fotografija',
    title: 'Ženske čarape sa srcem i sjajnom ivicom',
    slug: 'zenske-carape-sa-srcem-i-sjajnom-ivicom-12-pari',
    short: 'Sjajno srce i naborana ivica sa sjajnim koncem.',
    d: 'Mali sjaj za posebne dane. Srce i naborana ivica sa sjajnim koncem, na čarapama koje se vide i uz kraće nogavice.',
    colors: 'crna, teget, krem i antracit',
    extra: ['Naborana ivica na vrhu', 'Sjajni konac'],
    tags: ['zenske', 'srca', 'sjaj', 'paket', '12-pari'],
    pattern: ['graficki'],
  },
  {
    file: 'pruge-sa-srcem.jpg',
    alt: 'Ženske čarape na široke pruge sa malim srcem u tri boje, studijska fotografija',
    title: 'Ženske čarape na široke pruge sa srcem',
    slug: 'zenske-carape-na-siroke-pruge-sa-srcem-12-pari',
    short: 'Široke pruge i malo srce na nogavici.',
    d: 'Pruge koje se ne kriju, sa malim srcem kao potpisom. Tri para u mekim, zemljanim tonovima.',
    colors: 'crno-siva, krem-bež i braon',
    extra: ['Malo srce na nogavici'],
    tags: ['zenske', 'pruge', 'srca', 'paket', '12-pari'],
    pattern: ['tacke-i-pruge'],
  },
]
for (const n of NEW) {
  const exists = products.find((p) => p.slug === n.slug)
  console.log(exists ? 'već postoji:' : 'novi:', n.title)
  if (exists || !APPLY) continue
  const doc = await media(n.file, n.alt)
  const product = await payload.create({
    collection: 'products',
    context: context(),
    data: {
      title: n.title,
      slug: n.slug,
      status: 'active',
      shortDescription: n.short,
      description: richText(
        n.d,
        `U pakovanju je 12 pari iste veličine, u različitim bojama: ${n.colors}. Ženske čarape za svaki dan, domaće proizvodnje.`,
      ),
      features: ['U pakovanju je 12 pari iste veličine', `Boje: ${n.colors}`, ...n.extra].map(
        (t) => ({ text: t }),
      ),
      gallery: [{ image: doc.id }],
      productType: 'zenske',
      brand: 'Cambio',
      tags: n.tags,
      category: ['odrasli', 'paketi'] as never,
      pattern: n.pattern as never,
      defaultPrice: PRICE_W,
      options: [{ name: 'Veličina', kind: 'size', values: [{ value: '37-41' }] }],
      seo: {
        title: n.title,
        description: `${n.short} Pakovanje od 12 pari. Dostava za 2 do 5 radnih dana.`,
      },
      createdAt: stamp(),
    } as never,
  })
  skuNo++
  await payload.create({
    collection: 'variants',
    context: variantContext(),
    data: {
      product: product.id,
      option1: '37-41',
      price: PRICE_W,
      sku: `CAM-NP-${skuNo}-3741`,
      stock: 100,
      trackInventory: true,
      allowBackorder: false,
      position: 0,
    },
  })
  console.log('napravljen', product.id, n.title)
}
console.log(APPLY ? 'primenjeno' : 'samo pregled')
process.exit(0)
