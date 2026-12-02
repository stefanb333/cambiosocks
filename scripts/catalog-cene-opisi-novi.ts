/**
 * Jednokratno: (1) dodaje 7 novih ženskih modela (pakovanje od 12 pari, 37-41), (2) postavlja nove cene
 * paketa (ženske 1699, muške 1799, termo 2699, nazuvice 1399; pojedinačni parovi se ne diraju),
 * (3) sređuje opise: izbacuje "Pravimo ih u našoj fabrici u Novom Pazaru od 1995.", dodaje rečenicu o
 * pakovanju od 12 pari (i o različitim bojama kad slika pokazuje više boja) i rečenicu sa ključnom rečju.
 * Pre izmene pravi kopiju u .data/backups. Ponovno pokretanje ne pravi duplikate.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/catalog-cene-opisi-novi.ts
 */
import config from '@payload-config'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'
import type { Media, Product, Variant } from '@/payload-types'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
// Svaki poziv dobija nov objekat: Payload u njega upisuje svoje oznake
const context = () => ({ disableRevalidate: true })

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
const paragraph = (value: string) =>
  node('paragraph', [text(value)], { textFormat: 0, textStyle: '' })
const richText = (...paragraphs: string[]) => ({ root: node('root', paragraphs.map(paragraph)) })
const plain = (n: unknown): string => {
  const x = n as { text?: string; children?: unknown[] }
  return x.text ?? (x.children ?? []).map(plain).join('')
}

// ---------- Nove ženske čarape ----------
type NewProduct = {
  file: string
  alt: string
  title: string
  slug: string
  short: string
  d: string
  colors: string // sadržaj reda "Boje: ..."
  extra?: string[]
  tags: string[]
  pattern: string[]
}
const NEW: NewProduct[] = [
  {
    file: 'cvetici-naborana-manzetna.jpg',
    alt: 'Ženske čarape sa cvetićima i naboranom ivicom u četiri boje, studijska fotografija',
    title: 'Ženske čarape sa cvetićima i naboranom ivicom',
    slug: 'zenske-carape-sa-cveticima-i-naboranom-ivicom-12-pari',
    short: 'Cvetići na vrhu nogavice i nežna naborana ivica.',
    d: 'Mali cvetići za veliko raspoloženje. Naborana ivica koja lepo viri iz cipela, u mekanim, neutralnim tonovima.',
    colors: 'krem, bež, crna i siva',
    extra: ['Naborana ivica na vrhu'],
    tags: ['zenske', 'cvetici', 'paket', '12-pari'],
    pattern: ['graficki'],
  },
  {
    file: 'srca-na-linijama.jpg',
    alt: 'Ženske čarape sa srcima na tankim linijama u četiri boje, studijska fotografija',
    title: 'Ženske čarape sa srcima na linijama',
    slug: 'zenske-carape-sa-srcima-na-linijama-12-pari',
    short: 'Sitna srca nanizana na tankim linijama.',
    d: 'Sitna srca nanizana kao niz misli o nekom dragom. Nenametljiv dezen koji se lako slaže uz sve.',
    colors: 'bež, krem, teget i crna',
    extra: ['3/4 visina'],
    tags: ['zenske', 'srca', 'paket', '12-pari'],
    pattern: ['graficki'],
  },
  {
    file: 'sitne-kockice.jpg',
    alt: 'Ženske čarape sa sitnim kockicama u četiri boje, studijska fotografija',
    title: 'Ženske čarape sa sitnim kockicama',
    slug: 'zenske-carape-sa-sitnim-kockicama-12-pari',
    short: 'Sitne kockice raspoređene po celoj nogavici.',
    d: 'Diskretan dezen za one koji vole detalje. Sitne kockice koje deluju uredno i uz odelo i uz farmerke.',
    colors: 'bež, braon, teget i crna',
    extra: ['3/4 visina'],
    tags: ['zenske', 'kockice', 'paket', '12-pari'],
    pattern: ['graficki'],
  },
  {
    file: 'leopard-pruge.jpg',
    alt: 'Ženske čarape sa leopard prugama u četiri boje, studijska fotografija',
    title: 'Ženske čarape sa leopard prugama',
    slug: 'zenske-carape-sa-leopard-prugama-12-pari',
    short: 'Dve leopard pruge ispod manžetne.',
    d: 'Leopard u dozi koja se primeti. Dve široke pruge koje oživljavaju i najjednostavniju kombinaciju.',
    colors: 'krem, bež, teget i crna',
    extra: ['3/4 visina', 'Leopard pruge'],
    tags: ['zenske', 'leopard', 'pruge', 'paket', '12-pari'],
    pattern: ['graficki', 'zivotinje'],
  },
  {
    file: 'masnica-naborana-ivica.jpg',
    alt: 'Ženske čarape sa mašnicom i naboranom ivicom u četiri boje, studijska fotografija',
    title: 'Ženske čarape sa mašnicom na nogavici',
    slug: 'zenske-carape-sa-masnicom-na-nogavici-12-pari',
    short: 'Mala mašnica i naborana ivica na vrhu.',
    d: 'Jedna mala mašnica, sve što je potrebno. Nežna naborana ivica i tonovi koji se lako slažu.',
    colors: 'krem, bež, braon i crna',
    extra: ['Naborana ivica na vrhu'],
    tags: ['zenske', 'masnica', 'paket', '12-pari'],
    pattern: ['graficki'],
  },
  {
    file: 'sarene-leopard.jpg',
    alt: 'Šarene ženske čarape sa leopard dezenom u tri para, studijska fotografija',
    title: 'Ženske šarene čarape sa leopard dezenom',
    slug: 'zenske-sarene-carape-sa-leopard-dezenom-12-pari',
    short: 'Leopard dezen u živim, spojenim bojama.',
    d: 'Leopard koji ne zna za dosadu. Žive boje spojene u blokove, za dane kada želiš da te primete.',
    colors: 'tri šarena modela u živim bojama',
    extra: [],
    tags: ['zenske', 'leopard', 'sarene', 'paket', '12-pari'],
    pattern: ['graficki', 'zivotinje'],
  },
  {
    file: 'geometrijske-kocke.jpg',
    alt: 'Ženske šarene čarape sa geometrijskim dezenom u četiri para, studijska fotografija',
    title: 'Ženske šarene čarape sa geometrijskim dezenom',
    slug: 'zenske-sarene-carape-sa-geometrijskim-dezenom-12-pari',
    short: 'Geometrijske kocke u četiri živa kolorita.',
    d: 'Optička igra na svakom koraku. Geometrijske kocke i kontrastne pete i prsti u četiri živa kolorita.',
    colors: 'četiri šarena modela u živim bojama',
    extra: [],
    tags: ['zenske', 'geometrija', 'sarene', 'paket', '12-pari'],
    pattern: ['graficki'],
  },
]

// ---------- Nove cene ----------
const PRICE = { zenske: 1699, muske: 1799, termo: 2699, nazuvice: 1399 }
const isSingle = (p: Product) => Boolean(p.slug?.endsWith('-par'))
const priceFor = (p: Pick<Product, 'title' | 'productType' | 'colorGroup'>) => {
  if (/termo/i.test(p.title)) return PRICE.termo
  if (/nazuvic/i.test(p.title)) return PRICE.nazuvice
  const male = p.productType === 'muske' || (!p.productType && /^muske/.test(p.colorGroup ?? ''))
  return male ? PRICE.muske : PRICE.zenske
}

// ---------- Opisi ----------
const FACTORY = /\s*Pravimo ih u našoj fabrici u Novom Pazaru od 1995\.?/g
const gender = (p: Pick<Product, 'title' | 'productType' | 'colorGroup'>) =>
  p.productType === 'zenske' || /^Ženske/.test(p.title)
    ? 'Ženske'
    : p.productType === 'muske' || /^muske/.test(p.colorGroup ?? '')
      ? 'Muške'
      : ''
const keywordSentence = (p: Pick<Product, 'title' | 'productType' | 'colorGroup'>) => {
  const g = gender(p)
  if (/termo/i.test(p.title)) return 'Tople termo čarape za zimu, domaće proizvodnje.'
  if (/nazuvic/i.test(p.title))
    return `${g ? g + ' nazuvice' : 'Nazuvice'} za svaki dan, domaće proizvodnje.`
  if (/sportsk/i.test(p.title))
    return 'Sportske čarape za trening i rekreaciju, domaće proizvodnje.'
  return `${g ? g + ' čarape' : 'Čarape'} za svaki dan, domaće proizvodnje.`
}
/** Rečenica o pakovanju; kad red "Boje/Dezeni/Modeli" nabraja više boja, naglašava da dolaze različite. */
const packSentence = (features: string[], variantCount: number, id: number) => {
  const line = features.find((f) => /^(Boje|Dezeni):/i.test(f))
  const list = line?.replace(/^[^:]+:\s*/, '')
  const mixed = line && variantCount <= 3 && ![12].includes(id)
  if (!mixed || !list) return 'U pakovanju je 12 pari iste veličine.'
  return /^Dezeni/i.test(line!)
    ? `U pakovanju je 12 pari iste veličine, u više različitih dezena: ${list.replace(/^četiri, /i, 'četiri dezena ')}.`
    : `U pakovanju je 12 pari iste veličine, u različitim bojama: ${list}.`
}

const products = (await payload.find({ collection: 'products', pagination: false, depth: 0 }))
  .docs as Product[]
const variants = (await payload.find({ collection: 'variants', pagination: false, depth: 0 }))
  .docs as Variant[]
const features = (p: Product) => (p.features ?? []).map((f) => f.text)

if (APPLY) {
  await mkdir('.data/backups', { recursive: true })
  const file = `.data/backups/catalog-cene-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
  await writeFile(file, JSON.stringify({ products, variants }))
  console.log('rezervna kopija', file)
}

// 1. Nove cene i opisi postojećih proizvoda
let priced = 0
let described = 0
for (const p of products) {
  if (isSingle(p)) {
    // Pojedinačni parovi: samo izbacivanje rečenice o fabrici i ključna reč
    const first = plain(
      (p.description as never as { root: { children: unknown[] } }).root.children[0],
    )
    const base = first.replace(FACTORY, '').trim()
    if (APPLY && first !== base)
      await payload.update({
        collection: 'products',
        id: p.id,
        context: context(),
        data: { description: richText(base, keywordSentence(p)) as never },
      })
    described++
    continue
  }
  const price = priceFor(p)
  const own = variants.filter((v) => v.product === p.id)
  const first = plain(
    (p.description as never as { root: { children: unknown[] } }).root.children[0],
  )
  const base = first.replace(FACTORY, '').trim()
  const body = packSentence(features(p), own.length, p.id)
  console.log(`#${p.id} ${p.title} -> ${price}`)
  priced++
  described++
  if (!APPLY) continue
  await payload.update({
    collection: 'products',
    id: p.id,
    context: context(),
    data: {
      defaultPrice: price,
      description: richText(base, `${body} ${keywordSentence(p)}`) as never,
    },
  })
  for (const v of own)
    if (v.price !== price)
      await payload.update({
        collection: 'variants',
        id: v.id,
        context: { disableRevalidate: true, skipAggregateSync: false },
        data: { price },
      })
}
console.log('cene:', priced, '| opisi:', described)

// 2. Novi proizvodi
const stored = async (doc: Media) => {
  if (!process.env.S3_BUCKET) return true // lokalno: fajlovi su u folderu media/
  const urls = [doc.url, ...Object.values(doc.sizes ?? {}).map((s) => s?.url)]
  for (const url of urls)
    if (url?.startsWith('http') && !(await fetch(url, { method: 'HEAD' })).ok) return false
  return true
}
const top = products.find((p) => p.id === 52)
if (!top) throw new Error('nema proizvoda 52')
const maxSku = Math.max(
  0,
  ...variants.map((v) => Number(/^CAM-NP-(\d+)-/.exec(v.sku ?? '')?.[1] ?? 0)),
)
let skuNo = maxSku
let seq = 0
for (const n of NEW) {
  seq++
  const exists = products.find((p) => p.slug === n.slug)
  const lines = ['U pakovanju je 12 pari iste veličine', `Boje: ${n.colors}`, ...(n.extra ?? [])]
  console.log(exists ? 'već postoji:' : 'novi:', n.title, '->', PRICE.zenske)
  if (exists || !APPLY) continue

  const data = await readFile(path.resolve('scripts/assets/zenske-nove', n.file))
  const upload = { name: n.file, data, mimetype: 'image/jpeg', size: data.length }
  const found = await payload.find({
    collection: 'media',
    where: { alt: { equals: n.alt } },
    limit: 1,
    depth: 0,
  })
  let doc =
    found.docs[0] ??
    (await payload.create({
      collection: 'media',
      data: { alt: n.alt },
      file: upload,
      context: context(),
    }))
  for (let attempt = 1; !(await stored(doc)); attempt++) {
    if (attempt > 3) throw new Error('slika nije stigla u skladište: ' + n.file)
    doc = await payload.update({
      collection: 'media',
      id: doc.id,
      data: {},
      file: upload,
      context: context(),
    })
    await new Promise((resolve) => setTimeout(resolve, 3000))
  }

  const mixed = `U pakovanju je 12 pari iste veličine, u različitim bojama: ${n.colors}.`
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
        `${mixed} ${keywordSentence({ title: n.title, productType: 'zenske', colorGroup: null })}`,
      ) as never,
      features: lines.map((value) => ({ text: value })),
      gallery: [{ image: doc.id }],
      productType: 'zenske',
      brand: 'Cambio',
      tags: n.tags,
      category: ['odrasli', 'paketi'] as never,
      pattern: n.pattern as never,
      defaultPrice: PRICE.zenske,
      options: [{ name: 'Veličina', kind: 'size', values: [{ value: '37-41' }] }],
      seo: {
        title: n.title,
        description: `${n.short} Pakovanje od 12 pari. Dostava za 2 do 5 radnih dana.`,
      },
      // Odmah posle proizvoda 60 i 52 (njih je klijent postavio prvima), pre ostalih
      createdAt: new Date(new Date(top.createdAt).getTime() - seq * 1000).toISOString(),
    } as never,
  })
  skuNo++
  await payload.create({
    collection: 'variants',
    context: { disableRevalidate: true, skipAggregateSync: false },
    data: {
      product: product.id,
      option1: '37-41',
      price: PRICE.zenske,
      sku: `CAM-NP-${skuNo}-3741`,
      stock: 100,
      trackInventory: true,
      allowBackorder: false,
      position: 0,
    },
  })
  console.log('napravljen', product.id, n.title, doc.url)
}
console.log(APPLY ? 'primenjeno' : 'samo pregled')
process.exit(0)
