/**
 * Jednokratno: u listi proizvoda (poredak "Izdvojeno" = od najnovijeg) dva ženska modela sa
 * tufnama i prugama stoje jedan pored drugog, na prva dva mesta (isti red na telefonu i računaru):
 *   60 Ženske čarape sa velikim tufnama i prugama
 *   52 Ženske čarape sa tufnama i prugama
 * Radi se tako što im se datum kreiranja pomeri malo iznad najnovijeg proizvoda; ostalim
 * proizvodima redosled ostaje isti. Posle primene pokrenuti scripts/revalidate.mjs.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/zenske-tufne-prvi-red.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)

const FIRST = 60
const SECOND = 52

const pair = await payload.find({
  collection: 'products',
  where: { id: { in: [FIRST, SECOND] } },
  limit: 2,
  depth: 0,
  select: { title: true, createdAt: true },
})
if (pair.docs.length !== 2) throw new Error('nisu pronađena oba proizvoda')
for (const p of pair.docs) console.log(p.id, p.title, '| pre:', p.createdAt)

const newest = (
  await payload.find({
    collection: 'products',
    where: { id: { not_in: [FIRST, SECOND] } },
    sort: '-createdAt',
    limit: 1,
    depth: 0,
    select: { createdAt: true },
  })
).docs[0]
const base = new Date(newest.createdAt).getTime()
console.log('najnoviji ostali proizvod:', newest.createdAt)

if (APPLY) {
  const set = async (id: number, offsetSeconds: number) =>
    payload.update({
      collection: 'products',
      id,
      context: { disableRevalidate: true },
      data: { createdAt: new Date(base + offsetSeconds * 1000).toISOString() },
    })
  await set(FIRST, 20)
  await set(SECOND, 10)
}
console.log(APPLY ? 'gotovo' : 'samo pregled')
process.exit(0)
