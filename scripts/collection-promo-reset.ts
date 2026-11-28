/**
 * Jednokratno: na četiri kategorije promo kartica zadržava samo svoju sliku, a tekst i dugme
 * uzima sa početne (prazna polja). Pokretanje: npm run payload -- run scripts/collection-promo-reset.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
for (const slug of ['nova-godina', 'muske-carape', 'zenske-carape', 'sport-i-aktivne']) {
  const { docs } = await payload.find({
    collection: 'shop-collections',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  const doc = docs[0]
  if (!doc) continue
  const image = (doc.banner?.image as number | null | undefined) ?? null
  await payload.update({
    collection: 'shop-collections',
    id: doc.id,
    context: { disableRevalidate: true },
    data: { banner: { image, text: null, ctaLabel: null, ctaUrl: null } } as never,
  })
  console.log(slug, 'slika', image)
}
process.exit(0)
