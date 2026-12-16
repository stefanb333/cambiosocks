import type { Order } from '@/payload-types'

export type FiscalResult =
  | { ok: true; pfr: string; pdfUrl: string; existed: boolean }
  | { ok: false; error: string; skipped?: boolean }

type TezgaResponse = {
  ok?: boolean
  status?: string
  fiskalGreska?: string
  error?: string
  fiskalni?: { pfrBroj?: string } | null
  javniPdfUrl?: string
  verifikacioniUrl?: string | null
}

const BASE = process.env.TEZGA_API_URL || 'https://pos.narbiz.com'

export function fiscalEnabled(): boolean {
  return Boolean(process.env.TEZGA_API_KEY)
}

export function fiscalExternalId(order: Pick<Order, 'orderNumber'>): string {
  return `CAMBIO-${order.orderNumber}`
}

function rsd(value: number) {
  return `${value.toLocaleString('sr-RS', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} RSD`
}

function receiptNote(
  order: Order,
  items: { kolicina: number; cenaSaPdv: number; popustRsd?: number }[],
) {
  const title = `Porudžbina ${order.name ?? ''}`.trim()
  const full = items.reduce((sum, item) => sum + item.kolicina * item.cenaSaPdv, 0)
  const discount =
    items.reduce((sum, item) => sum + (item.popustRsd ?? 0), 0) + (order.discountTotal ?? 0)
  if (discount <= 0) return title
  return `${title}. Cena bez popusta: ${rsd(full)}. Popust: ${rsd(discount)}. Za uplatu: ${rsd(full - discount)}.`
}

function receiptBody(order: Order) {
  const rate = process.env.TEZGA_TAX_RATE
  const items = (order.lineItems ?? []).map((item) => {
    const full = Math.max(item.compareAtPrice ?? 0, item.unitPrice)
    const rowDiscount = Math.round((full - item.unitPrice) * item.quantity * 100) / 100
    return {
      naziv: [item.title, item.variantTitle].filter(Boolean).join(' - ') || 'Čarape',
      ...(item.sku ? { sifra: item.sku } : {}),
      kolicina: item.quantity,
      cenaSaPdv: full,
      ...(rowDiscount > 0 ? { popustRsd: rowDiscount } : {}),
      jedinicaMere: 'kom',
      ...(rate ? { poreskaStopa: rate } : {}),
    }
  })
  if ((order.shippingTotal ?? 0) > 0)
    items.push({
      naziv: 'Dostava',
      kolicina: 1,
      cenaSaPdv: order.shippingTotal as number,
      jedinicaMere: 'usluga',
      ...(rate ? { poreskaStopa: rate } : {}),
    } as (typeof items)[number])
  return {
    externalId: fiscalExternalId(order),
    tok: 'fiskalni',
    nacinPlacanja: 'Pouzeće',
    cenaIzZahteva: true,
    posaljiMejl: process.env.TEZGA_SEND_EMAIL !== 'false',
    napomena: receiptNote(order, items),
    kupac: {
      naziv: order.shippingAddress?.name || 'Kupac',
      email: order.email,
    },
    stavke: items,
    ...((order.discountTotal ?? 0) > 0 ? { popustRsd: order.discountTotal } : {}),
  }
}

export async function fiscalizeOrder(order: Order): Promise<FiscalResult> {
  const key = process.env.TEZGA_API_KEY
  if (!key) return { ok: false, skipped: true, error: 'TEZGA_API_KEY nije podešen' }
  try {
    const res = await fetch(`${BASE}/api/integrations/order?provider=custom`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-tezga-api-key': key },
      body: JSON.stringify(receiptBody(order)),
      signal: AbortSignal.timeout(20000),
    })
    const body = (await res.json().catch(() => ({}))) as TezgaResponse
    if (res.status === 200 && body.fiskalni?.pfrBroj)
      return {
        ok: true,
        pfr: body.fiskalni.pfrBroj,
        pdfUrl: body.javniPdfUrl ?? body.verifikacioniUrl ?? '',
        existed: body.status === 'postojalo',
      }
    return {
      ok: false,
      error: body.fiskalGreska || body.error || `Tezga ${res.status}`,
    }
  } catch (error) {
    return { ok: false, error: (error as Error).message }
  }
}
