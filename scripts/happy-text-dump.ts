/**
 * Samo čitanje (kopija -happy): svi tekstovi iz CMS-a (globali i kolekcije) kao "putanja<TAB>tekst", radi lekture.
 * Pokretanje: OUT=<fajl> npm run payload -- run scripts/happy-text-dump.ts
 */
import config from '@payload-config'
import fs from 'node:fs'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const SKIP =
  /(^|\.)(id|url|filename|mimeType|sourceUrl|slug|blockType|blockName|globalType|createdAt|updatedAt|type|format|direction|mode|style|textStyle|version|theme|tagTheme|color|bandColor|sku|status|newTab|focalX|focalY|textFormat|indent|detail|_status|email|phone|code|token|hash|salt)$/
const lines: string[] = []
const seen = new Set<string>()
function walk(o: unknown, p: string) {
  if (typeof o === 'string') {
    const t = o.trim()
    const key =
      p
        .replace(/\[\d+\]/g, '[]')
        .split('.')
        .pop() || ''
    if (t.length < 3 || SKIP.test(key) || /^(https?:|\/|#|\d)/.test(t) || seen.has(t)) return
    seen.add(t)
    lines.push(`${p}\t${t.replace(/\n/g, ' ⏎ ')}`)
    return
  }
  if (Array.isArray(o)) return o.forEach((v, i) => walk(v, `${p}[${i}]`))
  if (o && typeof o === 'object')
    for (const [k, v] of Object.entries(o)) if (!SKIP.test(k)) walk(v, `${p}.${k}`)
}
for (const slug of ['home-page', 'header', 'footer', 'shop-settings', 'promo-bar'] as const)
  walk(await payload.findGlobal({ slug, depth: 0 }), slug)
for (const c of ['shop-collections', 'pages', 'posts', 'products', 'media'] as const) {
  const r = await payload.find({ collection: c, limit: 500, depth: 0 })
  for (const d of r.docs)
    walk(
      d,
      `${c}/${(d as { slug?: string; filename?: string }).slug ?? (d as { filename?: string }).filename}`,
    )
}
fs.writeFileSync(process.env.OUT || 'texts.tsv', lines.join('\n'))
console.log('linija', lines.length)
process.exit(0)
