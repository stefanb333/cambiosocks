/**
 * Zakazana Netlify funkcija: svakog sata osvežava status porudžbina koje imaju BEX pošiljku
 * (Potvrđena -> Poslata kad kurir preuzme, -> Isporučena kad BEX javi dostavu; kupac dobija
 * email o slanju). Poziva /api/orders/bex-sync sa REVALIDATE_SECRET.
 */

export default async () => {
  const base = process.env.URL || process.env.NEXT_PUBLIC_SERVER_URL
  const secret = process.env.REVALIDATE_SECRET
  if (!base || !secret || !process.env.BEX_API_TOKEN) return new Response('BEX sync preskočen')
  const res = await fetch(`${base}/api/orders/bex-sync`, {
    method: 'POST',
    headers: { authorization: `Bearer ${secret}` },
  })
  const text = await res.text()
  console.log('bex-sync', res.status, text.slice(0, 500))
  return new Response(text, { status: res.status })
}

export const config = { schedule: '0 * * * *' }
