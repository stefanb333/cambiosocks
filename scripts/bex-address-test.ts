/**
 * Proba uparivanja adresa sa BEX adresarom (samo čita, ne najavljuje pošiljke).
 * Pokretanje: npm run payload -- run scripts/bex-address-test.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'
import { resolveAddress } from '@/lib/bex'

const CASES = [
  { address1: 'Pante Gajića 22', postalCode: '36300', city: 'Novi Pazar' },
  { address1: 'Ulica 28. novembra 15', postalCode: '36300', city: 'Novi Pazar' },
  {
    address1: 'Bulevar oslobođenja 46a',
    address2: 'stan 12',
    postalCode: '21000',
    city: 'Novi Sad',
  },
  { address1: 'Obrenovićeva 20', address2: 'sprat 3, stan 9', postalCode: '18000', city: 'Niš' },
  { address1: 'Kneza Miloša 10', postalCode: '11000', city: 'Beograd' },
  { address1: 'Knez Mihailova 5', postalCode: '11000', city: 'Beograd' },
  { address1: 'Glavna 12', postalCode: '11080', city: 'Zemun' },
  { address1: 'Knez Mihailova 5', postalCode: '11070', city: 'Beograd – Zemun' },
  { address1: 'Obrenovićeva 20', postalCode: '18106', city: 'Niš – Medijana' },
  { address1: 'Kralja Petra I 10', postalCode: '34000', city: 'Kragujevac' },
  { address1: 'Nemanjina bb', postalCode: '18000', city: 'Niš' },
  { address1: 'Nepoznata 3', postalCode: '99999', city: 'Nigde' },
]
for (const c of CASES) {
  const r = await resolveAddress(c)
  console.log(
    `${c.address1}, ${c.postalCode} ${c.city}\n  -> tip ${r.adressType} | mesto ${r.matchedPlace ?? '-'} | ulica ${r.matchedStreet ?? '-'} | br ${r.houseNumber} | stan "${r.apartment}"${r.warnings.length ? `\n  ! ${r.warnings.join(' | ')}` : ''}`,
  )
}

if (process.env.BODY) {
  const { shipmentRequest } = await import('@/lib/bex')
  const order = {
    id: 1,
    name: '#1042',
    email: 'kupac@example.com',
    phone: '0641234567',
    paymentMethod: 'cod',
    paymentStatus: 'pending',
    total: 3600,
    customerNote: 'Zvoniti dva puta',
    shippingAddress: {
      name: 'Marko Petrović',
      address1: 'Obrenovićeva 20',
      address2: 'stan 9',
      postalCode: '18000',
      city: 'Niš',
      phone: '0641234567',
    },
    lineItems: [{ title: 'Muške čarape (12 pari)', quantity: 3 }],
  }
  const r = await shipmentRequest(order as never, await getPayload({ config }))
  console.log(JSON.stringify(r.body, null, 1), r.warnings)
}
process.exit(0)
