/** Jednokratno: osnovna cena pojedinačnih parova (19-25) vraćena na cenu njihovih varijanti. */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
for (const id of [19, 20, 21, 22, 23, 24, 25]) {
  const p = await payload.findByID({ collection: 'products', id, depth: 0 })
  console.log(id, p.title, 'default', p.defaultPrice, 'min', p.minPrice)
  if (p.minPrice && p.defaultPrice !== p.minPrice)
    await payload.update({
      collection: 'products',
      id,
      context: { disableRevalidate: true },
      data: { defaultPrice: p.minPrice },
    })
}
process.exit(0)
