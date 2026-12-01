/**
 * Jednokratno: otprema fotografiju sa teniskog terena (scripts/assets/sport) u Medije i upisuje
 * je kao "Slika na početnoj" kolekcije Sportske čarape. Slika u zaglavlju kolekcije se ne menja.
 * Posle otpremanja proverava da li su fajlovi stigli u skladište i ponavlja ako nisu (D-069).
 * Posle primene pokrenuti scripts/revalidate.mjs ili sačuvati kolekciju u adminu.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/home-sport-image.ts
 */
import config from '@payload-config'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'
import type { Media } from '@/payload-types'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
// Svaki poziv dobija nov objekat: sa deljenim kontekstom samo prvi fajl stigne u skladište
const context = () => ({ disableRevalidate: true })

const NAME = 'tenis-teren.jpg'
const ALT =
  'Muškarac sedi na plavom teniskom terenu u belim čarapama i patikama, pored reketa i loptica'

const stored = async (doc: Media) => {
  if (!process.env.S3_BUCKET) return true // lokalno: fajlovi su u folderu media/
  const urls = [doc.url, ...Object.values(doc.sizes ?? {}).map((s) => s?.url)]
  for (const url of urls)
    if (url?.startsWith('http') && !(await fetch(url, { method: 'HEAD' })).ok) return false
  return true
}

const collection = (
  await payload.find({
    collection: 'shop-collections',
    where: { slug: { equals: 'sport-i-aktivne' } },
    limit: 1,
    depth: 0,
  })
).docs[0]
if (!collection) throw new Error('nema kolekcije sport-i-aktivne')
console.log(
  'slika u zaglavlju (ostaje):',
  collection.image,
  '| slika na početnoj pre:',
  collection.homeImage,
)

if (APPLY) {
  const data = await readFile(path.resolve(process.cwd(), 'scripts/assets/sport', NAME))
  const upload = { name: NAME, data, mimetype: 'image/jpeg', size: data.length }
  const found = await payload.find({
    collection: 'media',
    where: { alt: { equals: ALT } },
    limit: 1,
    depth: 0,
  })
  let doc =
    found.docs[0] ??
    (await payload.create({
      collection: 'media',
      data: { alt: ALT },
      file: upload,
      context: context(),
    }))
  for (let attempt = 1; !(await stored(doc)); attempt++) {
    if (attempt > 3) throw new Error('slika nije stigla u skladište: ' + NAME)
    console.log('ponovo otpremam', NAME)
    doc = await payload.update({
      collection: 'media',
      id: doc.id,
      data: {},
      file: upload,
      context: context(),
    })
    await new Promise((resolve) => setTimeout(resolve, 3000))
  }
  await payload.update({
    collection: 'shop-collections',
    id: collection.id,
    context: context(),
    data: { homeImage: doc.id },
  })
  console.log('slika na početnoj:', doc.id, doc.url)
}
console.log(APPLY ? 'gotovo' : 'samo pregled')
process.exit(0)
