/**
 * Jednokratno: otprema nove fotografije pogona iz scripts/assets/o-nama u Medije i njima menja
 * stare na stranici "O nama": veliku sliku na vrhu i slike prve priče. Ostalo se ne dira, a stare
 * slike ostaju u Medijima. Posle otpremanja proverava da li su fajlovi stigli u skladište i
 * ponavlja ako nisu (D-069).
 * Posle primene pokrenuti scripts/revalidate.mjs ili sačuvati stranicu u adminu.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/about-photos.ts
 */
import config from '@payload-config'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'
import type { Media } from '@/payload-types'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
const DIR = path.resolve(process.cwd(), 'scripts/assets/o-nama')
// Svaki poziv dobija nov objekat: sa deljenim kontekstom samo prvi fajl stigne u skladište
const context = () => ({ disableRevalidate: true })

type Photo = { file: string; alt: string }

const HERO: Photo = {
  file: 'pogon-hala',
  alt: 'Hala fabrike Cambio sa redovima mašina za pletenje čarapa',
}
// Prva slika je velika pored teksta, druge dve su u redu ispod (3:2, kao i fotografije)
const STORY: Photo[] = [
  { file: 'pogon-radnik', alt: 'Radnik u Cambio majici proverava čarapu na mašini za pletenje' },
  { file: 'pogon-etiketa', alt: 'Postavljanje Cambio etikete na teget čarape sa cvetićima' },
  { file: 'pogon-masine', alt: 'Niz mašina za pletenje čarapa u fabrici Cambio' },
]

const stored = async (doc: Media) => {
  if (!process.env.S3_BUCKET) return true // lokalno: fajlovi su u folderu media/
  const urls = [doc.url, ...Object.values(doc.sizes ?? {}).map((s) => s?.url)]
  for (const url of urls)
    if (url?.startsWith('http') && !(await fetch(url, { method: 'HEAD' })).ok) return false
  return true
}

async function media(file: string, alt: string): Promise<number> {
  const name = `${file}.jpg`
  const data = await readFile(path.join(DIR, name))
  const upload = { name, data, mimetype: 'image/jpeg', size: data.length }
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
    if (attempt > 3) throw new Error('slika nije stigla u skladište: ' + name)
    console.log('ponovo otpremam', name)
    doc = await payload.update({
      collection: 'media',
      id: doc.id,
      data: {},
      file: upload,
      context: context(),
    })
    await new Promise((resolve) => setTimeout(resolve, 3000))
  }
  return doc.id
}

const page = (
  await payload.find({
    collection: 'pages',
    where: { slug: { equals: 'o-nama' } },
    limit: 1,
    depth: 0,
    draft: true,
  })
).docs[0]
if (!page) throw new Error('Stranica o-nama ne postoji.')
const layout = page.layout ?? []
console.log('status', page._status, '| blokovi', layout.map((b) => b.blockType).join(', '))
// Neobjavljene izmene iz admina ne smeju da se objave ovim putem
if (page._status !== 'published') throw new Error('stranica ima neobjavljene izmene')

const hero = layout.find((b) => b.blockType === 'pageHero')
const story = layout.find((b) => b.blockType === 'story')
if (!hero || !story) throw new Error('nema hero sekcije ili priče')
console.log('stare slike: hero', hero.image, '| priča', story.images?.map((i) => i.image).join(','))

if (APPLY) {
  const heroImage = await media(HERO.file, HERO.alt)
  const images: { image: number }[] = []
  for (const p of STORY) images.push({ image: await media(p.file, p.alt) })
  await payload.update({
    collection: 'pages',
    id: page.id,
    context: context(),
    data: {
      layout: layout.map((b) =>
        b === hero ? { ...hero, image: heroImage } : b === story ? { ...story, images } : b,
      ),
      _status: 'published',
    },
  })
}
console.log(APPLY ? 'gotovo' : 'samo pregled')
process.exit(0)
