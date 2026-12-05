/**
 * Zakazana Netlify funkcija (svakih 5 minuta): sigurnosna mreža za automatsku najavu u BEX.
 * Nove porudžbine koje nisu najavljene pri porudžbini najavljuje /api/orders/bex-auto.
 */

export default async () => {
  const base = process.env.URL || process.env.NEXT_PUBLIC_SERVER_URL
  const secret = process.env.REVALIDATE_SECRET
  if (!base || !secret || !process.env.BEX_API_TOKEN) return new Response('BEX auto preskočen')
  const res = await fetch(`${base}/api/orders/bex-auto`, {
    method: 'POST',
    headers: { authorization: `Bearer ${secret}` },
  })
  const text = await res.text()
  console.log('bex-auto', res.status, text.slice(0, 500))
  return new Response(text, { status: res.status })
}

export const config = { schedule: '*/5 * * * *' }
