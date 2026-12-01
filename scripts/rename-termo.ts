/**
 * Jednokratno: "frotir" postaje "termo" u svim tekstovima proizvoda i kolekcija (sportski ostaju
 * "sportske", bez "termo"), a ženskim 3/4
 * modelima se "3/4" briše iz naziva (filter ih i dalje prepoznaje po tagu "3-4"). Menja samo
 * pogođena polja, ne dira slugove ni tagove. Pre izmene pravi kopiju u .data/backups.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/rename-termo.ts
 */
import config from '@payload-config'
import { mkdir, writeFile } from 'node:fs/promises'
import { getPayload } from 'payload'
import type { Product, ShopCollection } from '@/payload-types'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
const context = () => ({ disableRevalidate: true })
const WOMEN_34 = new Set([14, 21, 49, 50, 51, 52, 53])

// Cele fraze prve (da rečenica ostane ispravna), pa pojedinačne reči
const PHRASES: [RegExp, string][] = [
  [/Mekan frotir/g, 'Mekano termo pletivo'],
  [/Frotir koji prija/g, 'Termo pletivo koje prija'],
  [/Frotir sa rebrastom/g, 'Termo čarape sa rebrastom'],
  [/Svetlosivi frotir sa/g, 'Svetlosive termo čarape sa'],
  [/Frotir za hladnije/g, 'Termo pletivo za hladnije'],
  [/tamnosivi frotir preuzima/g, 'tamnosivo termo pletivo preuzima'],
  [/Frotirsk(?:o|im|i|a|e|om|ih)(?![a-zčćšžđ])/g, 'Termo'],
  [/frotirsk(?:o|im|i|a|e|om|ih)(?![a-zčćšžđ])/g, 'termo'],
  [/Frotir/g, 'Termo'],
  [/frotir/g, 'termo'],
  [/FROTIR/g, 'TERMO'],
]
// Sportski proizvodi i kolekcija: ime ostaje "sportske", bez "termo"
const SPORT = new Set([33, 46])
const SPORT_PHRASES: [RegExp, string][] = [
  [/Bele sportske frotir čarape/g, 'Bele sportske rebraste čarape'],
  [/Bele frotir čarape za trening/g, 'Bele sportske čarape za trening'],
  [/Frotir sa rebrastom/g, 'Sportske čarape sa rebrastom'],
  [/Frotirsko stopalo/g, 'Mekano stopalo'],
  [/frotirskim stopalom/g, 'mekanim stopalom'],
  [/Frotir pletivo/g, 'Mekano pletivo'],
]
type Swap = (value: string) => string
const using =
  (phrases: [RegExp, string][]): Swap =>
  (value) =>
    phrases.reduce((s, [from, to]) => s.replace(from, to), value)
const toTermo = using(PHRASES)
const toSport = using(SPORT_PHRASES)

/** Menja tekstove u bilo kom polju (i unutar rich text strukture). */
const deep = <T>(value: T, swap: Swap): T => {
  if (typeof value === 'string') return swap(value) as T
  if (Array.isArray(value)) return value.map((v) => deep(v, swap)) as T
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, deep(v, swap)])) as T
  return value
}

/** Polja koja se razlikuju posle zamene; slike i veze (depth 0 su brojevi) ostaju iste. */
const changed = <T extends object>(doc: T, next: Partial<T>) =>
  Object.fromEntries(
    Object.entries(next).filter(
      ([k, v]) => JSON.stringify(v) !== JSON.stringify(doc[k as keyof T]),
    ),
  )

const noWomen34 = (title: string) => {
  const rest = title.replace(/3\/4\s*/, '')
  return rest.charAt(0).toUpperCase() + rest.slice(1)
}

const products = (await payload.find({ collection: 'products', pagination: false, depth: 0 }))
  .docs as Product[]
const collections = (
  await payload.find({ collection: 'shop-collections', pagination: false, depth: 0 })
).docs as ShopCollection[]

const productPlan = products.flatMap((p) => {
  const swap = SPORT.has(p.id) ? toSport : toTermo
  const rename = (t: string) => (WOMEN_34.has(p.id) ? noWomen34(swap(t)) : swap(t))
  const data = changed(p, {
    title: rename(p.title),
    shortDescription: deep(p.shortDescription, swap),
    description: deep(p.description, swap),
    features: deep(p.features, swap),
    colorLabel: deep(p.colorLabel, swap),
    seo: p.seo
      ? {
          ...p.seo,
          title: p.seo.title ? rename(p.seo.title) : p.seo.title,
          description: deep(p.seo.description, swap),
        }
      : p.seo,
  })
  return Object.keys(data).length ? [{ doc: p, data }] : []
})
const collectionPlan = collections.flatMap((c) => {
  const swap = c.slug === 'sport-i-aktivne' ? toSport : toTermo
  const data = changed(c, {
    title: swap(c.title),
    heroHeading: deep(c.heroHeading, swap),
    heroText: deep(c.heroText, swap),
    description: deep(c.description, swap),
    seo: deep(c.seo, swap),
  })
  return Object.keys(data).length ? [{ doc: c, data }] : []
})

const titles = products.map(
  (p) => (productPlan.find((x) => x.doc.id === p.id)?.data.title as string) ?? p.title,
)
const double = titles.filter((t, i) => titles.indexOf(t) !== i)
if (double.length) throw new Error('dupli nazivi: ' + double.join(', '))
const sportLeft = [
  ...productPlan.filter((x) => SPORT.has(x.doc.id)),
  ...collectionPlan.filter((x) => x.doc.slug === 'sport-i-aktivne'),
].filter((x) => /frotir|termo/i.test(JSON.stringify(x.data)))
if (sportLeft.length) throw new Error('sportski tekst još pominje frotir/termo')

for (const { doc, data } of productPlan)
  console.log(
    `#${doc.id} ${doc.title} -> ${data.title ?? '(isti naziv)'} | ${Object.keys(data).join(',')}`,
  )
for (const { doc, data } of collectionPlan)
  console.log(`kolekcija ${doc.slug}: ${Object.keys(data).join(',')}`)
console.log('proizvoda', productPlan.length, '| kolekcija', collectionPlan.length)

if (APPLY) {
  await mkdir('.data/backups', { recursive: true })
  const file = `.data/backups/rename-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
  await writeFile(
    file,
    JSON.stringify({
      products: productPlan.map((x) => x.doc),
      collections: collectionPlan.map((x) => x.doc),
    }),
  )
  console.log('rezervna kopija', file)
  for (const { doc, data } of productPlan) {
    await payload.update({ collection: 'products', id: doc.id, data, context: context() })
    if (!data.title) continue
    // Naziv varijante sadrži naziv proizvoda: ponovno čuvanje ga osvežava
    const own = await payload.find({
      collection: 'variants',
      where: { product: { equals: doc.id } },
      pagination: false,
      depth: 0,
    })
    for (const v of own.docs)
      await payload.update({
        collection: 'variants',
        id: v.id,
        data: { option1: v.option1 },
        context: context(),
      })
  }
  for (const { doc, data } of collectionPlan)
    await payload.update({ collection: 'shop-collections', id: doc.id, data, context: context() })
}
console.log(APPLY ? 'primenjeno' : 'samo pregled')
process.exit(0)
