/**
 * Jednokratno (kopija -happy): nove hero slike (desktop 15:4, telefon 3:4) u Media i na Početnu stranicu.
 * Pokretanje: PREP=<folder> npm run payload -- run scripts/happy-hero-image.ts
 */
import config from '@payload-config'
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

const PREP = process.env.PREP || ''
const payload = await getPayload({ config })
const ctx = { disableRevalidate: true }
const ALT = 'Deda Mraz sa irvasima leti iznad zimske šume pod crvenim nebom, Cambio Socks'

async function media(file: string): Promise<number> {
  const found = await payload.find({
    collection: 'media',
    where: { filename: { equals: file } },
    limit: 1,
    depth: 0,
  })
  if (found.docs[0]) return found.docs[0].id
  const full = path.join(PREP, file)
  if (!fs.existsSync(full)) throw new Error(`Nema fajla: ${full}`)
  const doc = await payload.create({
    collection: 'media',
    data: { alt: ALT },
    filePath: full,
    context: ctx,
  })
  console.log('otpremljeno', file, doc.id)
  return doc.id
}

const image = await media('cambio-hero-novogodisnji-desktop.webp')
const mobileImage = await media('cambio-hero-novogodisnji-telefon.webp')
const home = await payload.findGlobal({ slug: 'home-page', depth: 0 })
await payload.updateGlobal({
  slug: 'home-page',
  context: ctx,
  data: { hero: { ...home.hero, image, mobileImage } } as never,
})
console.log('hero postavljen')
process.exit(0)
