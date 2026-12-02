/** Jednokratno: pojedinačni parovi (19-25) dobijaju nove cene (ženske 1699, muške 1799, nazuvice 1399). */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const PRICES: Record<number, number> = {
  19: 1799,
  20: 1799,
  21: 1699,
  22: 1399,
  23: 1399,
  24: 1799,
  25: 1699,
}
for (const [idStr, price] of Object.entries(PRICES)) {
  const id = Number(idStr)
  const vs = (
    await payload.find({
      collection: 'variants',
      where: { product: { equals: id } },
      pagination: false,
      depth: 0,
    })
  ).docs
  for (const v of vs)
    if (v.price !== price)
      await payload.update({
        collection: 'variants',
        id: v.id,
        context: { disableRevalidate: true, skipAggregateSync: false },
        data: { price },
      })
  await payload.update({
    collection: 'products',
    id,
    context: { disableRevalidate: true },
    data: { defaultPrice: price },
  })
  console.log(id, vs.length, 'varijanti ->', price)
}
process.exit(0)
