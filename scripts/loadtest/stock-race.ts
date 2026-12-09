/**
 * Test trke za zalihu (STAGING): artikal ima zalihu 5, pravi se 12 porudžbina za njega i sve se
 * ISTOVREMENO potvrđuju (status "potvrdjena" skida zalihu). Ispravno ponašanje: tačno 5 uspešnih
 * potvrda, zaliha 0, nijedna negativna. Ako je uspešnih više od 5, zaliha se čita pa piše bez
 * zaključavanja (trka) i prodaje se više nego što ima.
 * Pokretanje: node --env-file=.env.staging.local node_modules/payload/bin.js run scripts/loadtest/stock-race.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

if (!process.env.DATABASE_URL?.includes(':54331/')) {
  console.error('Odbijeno: ovo radi samo nad lokalnim stagingom (port 54331).')
  process.exit(1)
}

const payload = await getPayload({ config })
const STOCK = 5
const ORDERS = 12

const variant = (
  await payload.find({
    collection: 'variants',
    where: { trackInventory: { not_equals: false }, allowBackorder: { not_equals: true } },
    limit: 1,
    depth: 0,
  })
).docs[0]
await payload.update({
  collection: 'variants',
  id: variant.id,
  data: { stock: STOCK },
  context: { skipAggregateSync: true },
})
const product = typeof variant.product === 'object' ? variant.product.id : variant.product

const customer = await payload.create({
  collection: 'customers',
  data: { email: `race+${Date.now()}@example.com`, firstName: 'Race', lastName: 'Test' },
  overrideAccess: true,
})
const address = {
  name: 'Race Test',
  address1: 'Test 1',
  postalCode: '11000',
  city: 'Beograd',
  country: 'Srbija',
  phone: '0641234567',
}
const orders = []
for (let i = 0; i < ORDERS; i++)
  orders.push(
    await payload.create({
      collection: 'orders',
      overrideAccess: true,
      context: { skipEmails: true },
      data: {
        status: 'nova',
        customer: customer.id,
        email: `race+${i}@example.com`,
        phone: address.phone,
        shippingAddress: address,
        billingSameAsShipping: true,
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        shippingTotal: 0,
        lineItems: [
          {
            product,
            variant: variant.id,
            title: 'Race',
            sku: variant.sku,
            unitPrice: 100,
            quantity: 1,
          },
        ],
      } as never,
    }),
  )

console.log(`Varijanta ${variant.id} (${variant.sku}), zaliha ${STOCK}, ${ORDERS} porudžbina potvrđeno istovremeno`)
const results = await Promise.allSettled(
  orders.map((o) =>
    payload.update({
      collection: 'orders',
      id: o.id,
      overrideAccess: true,
      context: { skipEmails: true },
      data: { status: 'potvrdjena' } as never,
    }),
  ),
)
const ok = results.filter((r) => r.status === 'fulfilled').length
const after = await payload.findByID({ collection: 'variants', id: variant.id, depth: 0 })
console.log(`Uspešnih potvrda: ${ok} (dozvoljeno ${STOCK}), odbijenih: ${ORDERS - ok}`)
console.log(`Zaliha posle: ${after.stock} (ispravno 0)`)
console.log(
  ok > STOCK || (after.stock ?? 0) !== STOCK - Math.min(ok, STOCK) || ok * 1 !== STOCK - (after.stock ?? 0)
    ? `NALAZ: prodato ${ok} komada a zaliha je bila ${STOCK}, stanje ${after.stock}: trka potvrđena`
    : 'U redu: nema prodaje preko zalihe',
)
process.exit(0)
