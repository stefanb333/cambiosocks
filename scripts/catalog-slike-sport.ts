/**
 * Jednokratno (zahtevi klijenta): (1) nove fotografije na postojećim modelima 49, 51, 53, 54 i 41 (nove
 * boje upisane u opis), (2) sklanja 27 i 46 (bele sportske) i duplikat 65 (leopard pruge, isti dezen kao 49),
 * (3) novi paket "Sportske duge čarape" sa izborom boje, (4) "Čarape užeg kroja" postaju "Sport 3/4"
 * u bojama bela, crna, teget i svetlo siva melanž, (5) tri nova ženska modela (34, 36, 38 sa slika).
 * Pre izmene pravi kopiju u .data/backups. Pokretanje: [APPLY=1] npm run payload -- run scripts/catalog-slike-sport.ts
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
const PHOTOS: {
  id: number
  file: string
  alt: string
  colors?: string // nova lista boja (ako se menja)
}[] = [
  {
    id: 49,
    file: 'leopard-bordura-nove-boje.jpg',
    alt: 'Ženske čarape sa leopard bordurom u četiri boje, studijska fotografija',
    colors: 'maslinasta, krem, bordo i bež',
  },
  {
    id: 51,
    file: 'tigrasta-sara-pruge.jpg',
    alt: 'Ženske čarape sa tigrastom šarom i prugama na vrhu u četiri boje, studijska fotografija',
  },
  {
    id: 53,
    file: 'veliko-srce-nove-boje.jpg',
    alt: 'Ženske čarape sa velikim srcem u tigrastoj šari u četiri boje, studijska fotografija',
    colors: 'teget, krem, braon i bež',
  },
  {
    id: 54,
    file: 'tigrasti-dezen-nove-boje.jpg',
    alt: 'Ženske čarape sa tigrastim dezenom u četiri boje, studijska fotografija',
    colors: 'crna, teget, krem i braon',
  },
  {
    id: 41,
    file: 'tanke-pruge-nove-boje.jpg',
    alt: 'Čarape na tanke pruge u četiri boje, studijska fotografija',
    colors: 'teget, crna, siva i maslinasta',
  },
]
for (const ph of PHOTOS) {
  const p = byId(ph.id)
  const oldLine = (p.features ?? []).find((f) => /^Boje:/.test(f.text))?.text ?? ''
  const oldList = oldLine.replace(/^Boje:\s*/, '')
  console.log(
    `#${p.id} ${p.title}: nova slika${ph.colors ? `, boje: ${oldList} -> ${ph.colors}` : ''}`,
  )
  if (!APPLY) continue
  const doc = await media(ph.file, ph.alt)
  const rest = (p.gallery ?? []).slice(1).map((g) => ({ image: g.image }))
  const data: Record<string, unknown> = { gallery: [{ image: doc.id }, ...rest] }
  if (ph.colors && oldList) {
    data.features = (p.features ?? []).map((f) => ({
      text: f.text.replace(oldList, ph.colors!),
    }))
    data.description = richText(...paragraphs(p).map((t) => t.replace(oldList, ph.colors!)))
  }
  await payload.update({
    collection: 'products',
    id: p.id,
    context: context(),
    data: data as never,
  })
}

// ---------- 2. Sklanjanje ----------
for (const id of [27, 46, 65]) {
  console.log(`#${id} ${byId(id).title}: sklanja se (arhivirano)`)
  if (APPLY)
    await payload.update({
      collection: 'products',
      id,
      context: context(),
      data: { status: 'archived' },
    })
}

// ---------- 3. Sport 3/4 (nekadašnje "Čarape užeg kroja") ----------
const COLORS_34 = 'bela, crna, teget i svetlo siva melanž'
const SPORT_KW = 'Sportske 3/4 čarape za trening i rekreaciju, domaće proizvodnje.'
const SWATCH = {
  Bela: '#FFFFFF',
  Crna: '#0F0F0F',
  Teget: '#1F2A44',
  'Svetlo siva melanž': '#CBCBCB',
}
const SIZES = ['37-41', '41-45', '47-50']
const baseDesc =
  'Sportski par za trening i svaki dan: 3/4 visina koja prati stopalo, bez nabora na prstima i peti.'
{
  const pack = byId(14)
  const single = byId(21)
  console.log(`#14, #21: "${pack.title}" -> Sport 3/4 (boje: ${COLORS_34})`)
  if (APPLY) {
    // paket (14): dodaje crnu, teget i svetlo sivu melanž
    const own14 = variants.filter((v) => v.product === 14)
    const old = pack.options ?? []
    const colorOpt = old.find((o) => o.kind === 'color')
    const sizeOpt = old.find((o) => o.kind === 'size')
    if (!colorOpt || !sizeOpt) throw new Error('14: nedostaju opcije')
    const colorValues = [
      ...(colorOpt.values ?? []),
      ...['Crna', 'Teget', 'Svetlo siva melanž'].map((value) => ({
        value,
        swatch: SWATCH[value as keyof typeof SWATCH],
      })),
    ]
    await payload.update({
      collection: 'products',
      id: 14,
      context: context(),
      data: {
        title: 'Sport 3/4 čarape u paketu',
        shortDescription: 'Sportske 3/4 čarape u četiri boje.',
        description: richText(
          baseDesc,
          `U pakovanju je 12 pari iste veličine i boje; boju birate iz ponuđenih: ${COLORS_34}. ${SPORT_KW}`,
        ),
        features: [
          'U pakovanju je 12 pari iste veličine',
          `Boje na izbor: ${COLORS_34}`,
          'Uži kroj koji prati oblik stopala',
          '3/4 visina',
          'Pamuk koji diše',
        ].map((t) => ({ text: t })),
        tags: ['zenske', '3-4', 'sport', 'paket', '12-pari'],
        options: [sizeOpt, { ...colorOpt, values: colorValues }] as never,
        seo: {
          ...pack.seo,
          title: 'Sport 3/4 čarape u paketu',
          description:
            'Sportske 3/4 čarape u četiri boje. Pakovanje od 12 pari. Dostava za 2 do 5 radnih dana.',
        },
      },
    })
    const baseV = own14[0]
    let position = own14.length
    for (const color of ['Crna', 'Teget', 'Svetlo siva melanž']) {
      for (const size of SIZES) {
        const sku = `CAM-ZENSKE-CARAPE-3-${color.toUpperCase().replace(/[^A-Z]/g, '')}-14-${size.replace('-', '')}`
        if (variants.some((v) => v.sku === sku)) continue
        await payload.create({
          collection: 'variants',
          context: variantContext(),
          data: {
            product: 14,
            option1: size,
            option2: color,
            price: baseV.price,
            sku,
            stock: baseV.stock,
            trackInventory: baseV.trackInventory,
            allowBackorder: baseV.allowBackorder,
            position: position++,
          },
        })
      }
    }

    // pojedinačni par (21): "Siva" postaje "Svetlo siva melanž"
    const so = single.options ?? []
    await payload.update({
      collection: 'products',
      id: 21,
      context: context(),
      data: {
        title: 'Sport 3/4 čarape',
        shortDescription: 'Sportske 3/4 čarape u četiri boje.',
        description: richText(baseDesc, `Cena je za jedan par. ${SPORT_KW}`),
        features: [
          'Cena je za jedan par',
          `Boje: ${COLORS_34}`,
          'Uži kroj koji prati oblik stopala',
          '3/4 visina',
          'Pamuk koji diše',
        ].map((t) => ({ text: t })),
        tags: ['zenske', '3-4', 'sport', 'par'],
        options: so.map((o) =>
          o.kind === 'color'
            ? {
                ...o,
                values: (o.values ?? []).map((v) =>
                  v.value === 'Siva' ? { ...v, value: 'Svetlo siva melanž' } : v,
                ),
              }
            : o,
        ) as never,
        seo: {
          ...single.seo,
          title: 'Sport 3/4 čarape',
          description: 'Sportske 3/4 čarape u četiri boje. Dostava za 2 do 5 radnih dana.',
        },
      },
    })
    for (const v of variants.filter((x) => x.product === 21 && x.option2 === 'Siva'))
      await payload.update({
        collection: 'variants',
        id: v.id,
        context: variantContext(),
        data: { option2: 'Svetlo siva melanž' },
      })
  }
}

// ---------- 4. Slika 35 na pojedinačnom paru "Sportske čarape za trening" (25) ----------
const white = APPLY
  ? await media(
      'sportske-duge-bele.jpg',
      'Bele duge sportske čarape sa rebrastom nogavicom, studijska fotografija',
    )
  : null
{
  const p = byId(25)
  console.log(`#25 ${p.title}: nova prva slika (bele duge sportske)`)
  if (APPLY && white)
    await payload.update({
      collection: 'products',
      id: 25,
      context: context(),
      data: {
        gallery: [
          { image: white.id },
          ...(p.gallery ?? []).slice(1).map((g) => ({ image: g.image })),
        ],
      },
    })
}

// ---------- 5. Novi proizvodi ----------
const PRICE_W = 1699
const top = byId(52)
let skuNo = Math.max(
  0,
  ...variants.map((v) => Number(/^CAM-NP-(\d+)-/.exec(v.sku ?? '')?.[1] ?? 0)),
)
let seq = 7 // prethodnih 7 novih je već na mestima 1-7 iza proizvoda 60 i 52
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
    file: 'srce-tanka-linija.jpg',
    alt: 'Ženske čarape sa srcem na tankoj liniji u četiri boje, studijska fotografija',
    title: 'Ženske čarape sa srcem na tankoj liniji',
    slug: 'zenske-carape-sa-srcem-na-tankoj-liniji-12-pari',
    short: 'Malo srce na tankoj dvostrukoj liniji.',
    d: 'Skroman detalj sa velikim značenjem. Malo srce na tankoj liniji, u dubokim, zemljanim tonovima.',
    colors: 'teget, braon, crna i maslinasta',
    extra: ['Tanka linija sa srcem'],
    tags: ['zenske', 'srca', 'paket', '12-pari'],
    pattern: ['graficki'],
  },
  {
    file: 'srce-naborana-ivica.jpg',
    alt: 'Ženske čarape sa srcem i naboranom ivicom u četiri boje, studijska fotografija',
    title: 'Ženske čarape sa srcem i naboranom ivicom',
    slug: 'zenske-carape-sa-srcem-i-naboranom-ivicom-12-pari',
    short: 'Malo srce i nežna naborana ivica na vrhu.',
    d: 'Jedno malo srce na svakoj čarapi i naborana ivica koja lepo viri iz cipela.',
    colors: 'bordo, krem, teget i crna',
    extra: ['Naborana ivica na vrhu'],
    tags: ['zenske', 'srca', 'paket', '12-pari'],
    pattern: ['graficki'],
  },
  {
    file: 'leopard-masna.jpg',
    alt: 'Ženske čarape sa leopard mašnom u četiri boje, studijska fotografija',
    title: 'Ženske čarape sa leopard mašnom',
    slug: 'zenske-carape-sa-leopard-masnom-12-pari',
    short: 'Velika mašna u leopard dezenu.',
    d: 'Mašna sa karakterom. Leopard dezen na rebrastoj nogavici za one koje vole detalje.',
    colors: 'siva, crna, krem i braon',
    extra: ['Rebrasta nogavica'],
    tags: ['zenske', 'masna', 'leopard', 'paket', '12-pari'],
    pattern: ['graficki', 'zivotinje'],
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
      ) as never,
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

// Sportske duge čarape: izbor boje (bela, crna, siva melanž, teget) i tri veličine
{
  const slug = 'sportske-duge-carape-12-pari'
  const exists = products.find((p) => p.slug === slug)
  const colors = ['Bela', 'Crna', 'Siva melanž', 'Teget']
  const swatch = { Bela: '#FFFFFF', Crna: '#0F0F0F', 'Siva melanž': '#CBCBCB', Teget: '#1F2A44' }
  console.log(exists ? 'već postoji:' : 'novi:', 'Sportske duge čarape', '->', PRICE_W)
  if (!exists && APPLY && white) {
    const product = await payload.create({
      collection: 'products',
      context: context(),
      data: {
        title: 'Sportske duge čarape',
        slug,
        status: 'active',
        shortDescription: 'Duge sportske čarape sa rebrastom nogavicom u četiri boje.',
        description: richText(
          'Duge sportske čarape za teretanu, trčanje i svaki dan. Rebrasta nogavica koja drži oblik i mekano pletivo koje prija stopalu.',
          'U pakovanju je 12 pari iste veličine i boje; boju birate iz ponuđenih: bela, crna, siva melanž i teget. Sportske čarape za trening i rekreaciju, domaće proizvodnje.',
        ) as never,
        features: [
          'U pakovanju je 12 pari iste veličine',
          'Boje na izbor: bela, crna, siva melanž i teget',
          'Duga rebrasta nogavica',
          'Mekano pletivo',
        ].map((t) => ({ text: t })),
        gallery: [{ image: white.id }],
        productType: 'zenske',
        brand: 'Cambio',
        tags: ['zenske', 'sport', 'duge', 'trening', 'paket', '12-pari'],
        category: ['odrasli', 'paketi'] as never,
        pattern: ['jednobojni', 'sport-i-vozila'] as never,
        defaultPrice: PRICE_W,
        options: [
          { name: 'Veličina', kind: 'size', values: SIZES.map((value) => ({ value })) },
          {
            name: 'Boja',
            kind: 'color',
            values: colors.map((value) => ({
              value,
              swatch: swatch[value as keyof typeof swatch],
            })),
          },
        ],
        seo: {
          title: 'Sportske duge čarape',
          description:
            'Duge sportske čarape sa rebrastom nogavicom u četiri boje. Pakovanje od 12 pari. Dostava za 2 do 5 radnih dana.',
        },
        createdAt: stamp(),
      } as never,
    })
    skuNo++
    let position = 0
    for (const color of colors)
      for (const size of SIZES)
        await payload.create({
          collection: 'variants',
          context: variantContext(),
          data: {
            product: product.id,
            option1: size,
            option2: color,
            price: PRICE_W,
            sku: `CAM-NP-${skuNo}-${color.toUpperCase().replace(/[^A-Z]/g, '')}-${size.replace('-', '')}`,
            stock: 100,
            trackInventory: true,
            allowBackorder: false,
            image: color === 'Bela' ? white.id : undefined,
            position: position++,
          },
        })
    console.log('napravljen', product.id, 'Sportske duge čarape')
  }
}
console.log(APPLY ? 'primenjeno' : 'samo pregled')
process.exit(0)
