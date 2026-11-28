/**
 * Jednokratno (kopija -happy): rok dostave je 2 do 5 radnih dana. Pronalazi stare rokove ("2 do 4", "2-4", "1 do 5") u svim tekstovima CMS-a i zamenjuje ih. Bez APPLY samo ispisuje gde ih ima.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/happy-delivery-days.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const ctx = { disableRevalidate: true }
const APPLY = Boolean(process.env.APPLY)
const RE = /(?:2\s*(?:do|-|–)\s*4|1\s*(?:do|-|–)\s*5)(\s*radn(?:a|ih))?\s*dana/gi

const fixText = (s: string) =>
  s.replace(RE, (_m, radnih?: string) => (radnih ? '2 do 5 radnih dana' : '2 do 5 dana'))

/** Rekurzivno menja stringove; vraća [novo, broj izmena] */
function walk(o: unknown, where: string, hits: string[]): unknown {
  if (typeof o === 'string') {
    if (RE.test(o)) {
      RE.lastIndex = 0
      hits.push(`${where}: ${o.slice(0, 140)}`)
      return fixText(o)
    }
    RE.lastIndex = 0
    return o
  }
  if (Array.isArray(o)) return o.map((v, i) => walk(v, `${where}[${i}]`, hits))
  if (o && typeof o === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(o))
      out[k] = ['id', 'createdAt', 'updatedAt'].includes(k) ? v : walk(v, `${where}.${k}`, hits)
    return out
  }
  return o
}

for (const slug of ['home-page', 'header', 'footer', 'shop-settings', 'promo-bar'] as const) {
  const g = await payload.findGlobal({ slug, depth: 0 })
  const hits: string[] = []
  const next = walk(g, slug, hits) as Record<string, unknown>
  if (!hits.length) continue
  console.log(hits.join('\n'))
  if (APPLY) {
    delete next.id
    delete next.createdAt
    delete next.updatedAt
    delete next.globalType
    await payload.updateGlobal({ slug, data: next as never, context: ctx })
  }
}

for (const collection of ['pages', 'posts', 'products', 'shop-collections'] as const) {
  const res = await payload.find({ collection, limit: 200, depth: 0 })
  for (const doc of res.docs) {
    const hits: string[] = []
    const next = walk(doc, `${collection}/${(doc as { slug?: string }).slug}`, hits) as Record<
      string,
      unknown
    >
    if (!hits.length) continue
    console.log(hits.join('\n'))
    if (APPLY) {
      const data: Record<string, unknown> = {}
      for (const k of Object.keys(next))
        if (
          !['id', 'createdAt', 'updatedAt'].includes(k) &&
          JSON.stringify(next[k]) !== JSON.stringify((doc as unknown as Record<string, unknown>)[k])
        )
          data[k] = next[k]
      await payload.update({ collection, id: doc.id, data: data as never, context: ctx })
    }
  }
}

// Podešavanja: rok i opis dostave (i bez starog teksta, da bude jasno i kratko)
if (APPLY) {
  await payload.updateGlobal({
    slug: 'shop-settings',
    context: ctx,
    data: {
      deliveryEstimate: '2 do 5 radnih dana',
      shippingInfo:
        'Isporuka na teritoriji Srbije za 2 do 5 radnih dana. Plaćanje pouzećem. Zamena veličine u roku od 14 dana.',
    } as never,
  })
  console.log('primenjeno')
}
process.exit(0)
