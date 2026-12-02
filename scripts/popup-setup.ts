/**
 * Jednokratno: priprema popup sa popustom. (1) U Prodaja -> Popusti pravi kod CMB10% (10%, po
 * kupcu jednom) ako ga nema. (2) U Sajt -> Popup sa popustom upisuje početne tekstove i sliku
 * (slika: "Žena u prugastim čarapama sedi kraj jelke i kamina" iz Medija, ili IMAGE_ID).
 * Postojeći sadržaj popupa se ne prepisuje: popunjavaju se samo prazna polja.
 * Posle primene pokrenuti scripts/revalidate.mjs ili sačuvati popup u adminu.
 * Pokretanje: [APPLY=1] [IMAGE_ID=n] npm run payload -- run scripts/popup-setup.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)

const CODE = 'CMB10%'
const IMAGE_ALT = 'Žena u prugastim čarapama sedi kraj jelke i kamina'

// 1. Kod za popust
const discount = (
  await payload.find({
    collection: 'discounts',
    where: { code: { equals: CODE } },
    limit: 1,
    depth: 0,
  })
).docs[0]
console.log(
  'kod',
  CODE,
  discount ? `postoji (id ${discount.id}, ${discount.type} ${discount.value})` : 'ne postoji',
)

// 2. Slika
const imageId = process.env.IMAGE_ID
  ? Number(process.env.IMAGE_ID)
  : (
      await payload.find({
        collection: 'media',
        where: { alt: { equals: IMAGE_ALT } },
        limit: 1,
        depth: 0,
      })
    ).docs[0]?.id
console.log('slika:', imageId ?? 'nije pronađena')

const current = await payload.findGlobal({ slug: 'newsletter-popup', depth: 0 })
console.log(
  'popup pre:',
  JSON.stringify({ code: current.code, image: current.image, heading: current.heading }),
)

if (APPLY) {
  if (!discount) {
    await payload.create({
      collection: 'discounts',
      data: {
        code: CODE,
        type: 'percentage',
        value: 10,
        oncePerCustomer: true,
        active: true,
        note: 'Popup sa popustom (Sajt -> Popup sa popustom).',
      },
    })
  }
  await payload.updateGlobal({
    slug: 'newsletter-popup',
    context: { disableRevalidate: true },
    data: {
      enabled: current.enabled ?? true,
      code: current.code || CODE,
      ...(current.image || !imageId ? {} : { image: imageId }),
    },
  })
}
console.log(APPLY ? 'gotovo' : 'samo pregled')
process.exit(0)
