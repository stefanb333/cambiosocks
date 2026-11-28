import type { PricedCart, PricedLine } from '@/lib/pricing/cart'

/**
 * Statični pregled sajta (NEXT_PUBLIC_STATIC_PREVIEW=1, out folder za Netlify): nema servera ni
 * /api/cart/validate, pa se korpa računa iz /preview-cart.json (cene varijanti i dostava, upisani
 * pri izvozu iz istog obračuna kao na serveru). Kuponi u pregledu ne rade.
 */
export const STATIC_PREVIEW = process.env.NEXT_PUBLIC_STATIC_PREVIEW === '1'

type PreviewData = {
  shippingPrice: number
  freeShippingThreshold: number | null
  lines: Record<string, PricedLine>
}

let cache: Promise<PreviewData> | null = null
const load = () =>
  (cache ??= fetch('/preview-cart.json').then((r) => r.json() as Promise<PreviewData>))

export async function staticPriceCart(
  lines: { variantId: number; quantity: number }[],
  discountCode: string,
): Promise<PricedCart> {
  const data = await load()
  const priced: PricedLine[] = []
  const removed: PricedCart['removed'] = []
  for (const l of lines) {
    const base = data.lines[String(l.variantId)]
    if (!base) {
      removed.push({ variantId: l.variantId, reason: 'Proizvod više nije dostupan.' })
      continue
    }
    const max = base.maxQuantity ?? 99
    const quantity = Math.max(1, Math.min(l.quantity, max))
    priced.push({
      ...base,
      quantity,
      requestedQuantity: l.quantity,
      lineTotal: base.unitPrice * quantity,
      notice: null,
    })
  }
  const subtotal = priced.reduce((s, l) => s + l.lineTotal, 0)
  const free = data.freeShippingThreshold && subtotal >= data.freeShippingThreshold
  const shipping = priced.length && !free ? data.shippingPrice : 0
  return {
    lines: priced,
    removed,
    subtotal,
    discount: null,
    discountError: discountCode ? 'Kuponi nisu dostupni u pregledu sajta.' : null,
    shipping,
    total: subtotal + shipping,
    itemCount: priced.reduce((n, l) => n + l.quantity, 0),
  }
}
