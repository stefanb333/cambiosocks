/**
 * Jednokratno: blok sa naslovom na stranici "Ženske čarape" postaje crven. Ako je boja već
 * upisana (npr. iz admina), ništa ne menja.
 * Posle primene pokrenuti scripts/revalidate.mjs ili sačuvati kolekciju u adminu.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/hero-color-zenske.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
const RED = '#c8102e'

const collection = (
  await payload.find({
    collection: 'shop-collections',
    where: { slug: { equals: 'zenske-carape' } },
    limit: 1,
    depth: 0,
  })
).docs[0]
if (!collection) throw new Error('nema kolekcije zenske-carape')
console.log(collection.title, '| boja:', collection.heroColor || 'podrazumevana')

if (APPLY && !collection.heroColor) {
  await payload.update({
    collection: 'shop-collections',
    id: collection.id,
    context: { disableRevalidate: true },
    data: { heroColor: RED },
  })
}
console.log(APPLY ? 'gotovo' : 'samo pregled')
process.exit(0)
