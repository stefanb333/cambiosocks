import type { Order } from '@/payload-types'
import type { Payload } from 'payload'

/**
 * Podaci za kurirsku službu (BEX) iz porudžbine (D-079): primalac, adresa, telefon, otkupnina,
 * sadržaj i procena mase. Koriste ih blok na porudžbini u adminu, adresnica za štampu i CSV
 * izvoz za uvoz pošiljki. Bez ručnog prepisivanja adrese.
 */
export type Shipment = {
  /** Broj porudžbine, referenca na pošiljci (npr. #1001). */
  reference: string
  recipient: string
  phone: string
  street: string
  postalCode: string
  city: string
  country: string
  email: string
  /** Iznos koji kurir naplaćuje (pouzećem i još nije plaćeno), inače 0. */
  cod: number
  /** Vrednost pošiljke (ukupno sa dostavom). */
  value: number
  /** Broj pakovanja (jedno pakovanje je 12 pari). */
  packs: number
  pairs: number
  /** Masa u kg: zbir težina pakovanja iz varijanti, a gde težina nije uneta procena. */
  weightKg: number
  weightEstimated: boolean
  contents: string
  note: string
}

const PAIRS_PER_PACK = 12

/** Težina pakovanja kad u varijanti nije uneta (g): prosek izmerenih pakovanja. */
const DEFAULT_PACK_GRAMS = 550

/** Težine varijanti u gramima, po ID-u varijante. */
export type VariantGrams = Map<number, number>

const variantIdOf = (v: unknown): number | null =>
  typeof v === 'number'
    ? v
    : v && typeof v === 'object'
      ? ((v as { id?: number }).id ?? null)
      : null

/** Učitava težine (g) varijanti iz porudžbina, da adresnica i BEX dobiju tačnu masu. */
export async function variantGrams(payload: Payload, orders: Order[]): Promise<VariantGrams> {
  const ids = [
    ...new Set(
      orders
        .flatMap((o) => (o.lineItems ?? []).map((l) => variantIdOf(l.variant)))
        .filter((id): id is number => id !== null),
    ),
  ]
  const grams: VariantGrams = new Map()
  if (!ids.length) return grams
  const { docs } = await payload.find({
    collection: 'variants',
    where: { id: { in: ids } },
    limit: ids.length,
    pagination: false,
    depth: 0,
    overrideAccess: true,
    select: { weight: true },
  })
  for (const v of docs) if (v.weight) grams.set(v.id, v.weight)
  return grams
}

const plural = (n: number, one: string, many: string) =>
  n % 10 === 1 && n % 100 !== 11 ? one : many

export function shipmentFromOrder(order: Order, grams: VariantGrams = new Map()): Shipment {
  const a = order.shippingAddress ?? {}
  const lines = order.lineItems ?? []
  const packs = lines.reduce((n, l) => n + (l.quantity ?? 0), 0)
  const pairs = packs * PAIRS_PER_PACK
  let totalGrams = 0
  let weightEstimated = false
  for (const l of lines) {
    const g = grams.get(variantIdOf(l.variant) ?? -1)
    if (!g) weightEstimated = true
    totalGrams += (g ?? DEFAULT_PACK_GRAMS) * (l.quantity ?? 0)
  }
  const cod =
    order.paymentMethod === 'cod' && order.paymentStatus !== 'paid' ? (order.total ?? 0) : 0
  return {
    reference: order.name ?? String(order.id),
    recipient: a.name ?? '',
    phone: a.phone || order.phone || '',
    street: [a.address1, a.address2].filter(Boolean).join(', '),
    postalCode: a.postalCode ?? '',
    city: a.city ?? '',
    country: a.country || 'Srbija',
    email: order.email ?? '',
    cod,
    value: order.total ?? 0,
    packs,
    pairs,
    weightKg: Math.round(totalGrams) / 1000,
    weightEstimated,
    contents: `Čarape, ${packs} ${plural(packs, 'pakovanje', 'pakovanja')} (${pairs} pari)`,
    note: order.customerNote ?? '',
  }
}

/** Tekst za kopiranje u formu kurirske službe (jedan podatak po redu). */
export function shipmentText(s: Shipment): string {
  return [
    `Primalac: ${s.recipient}`,
    `Telefon: ${s.phone}`,
    `Adresa: ${s.street}`,
    `Mesto: ${s.postalCode} ${s.city}`,
    `Otkupnina: ${s.cod ? `${s.cod} RSD` : 'nema (plaćeno)'}`,
    `Sadržaj: ${s.contents}`,
    `Masa${s.weightEstimated ? ' (procena)' : ''}: ${s.weightKg} kg`,
    `Referenca: ${s.reference}`,
    ...(s.note ? [`Napomena kupca: ${s.note}`] : []),
  ].join('\n')
}

/** Kolone CSV izvoza za kurira (uvoz pošiljki u BEX portal ili Excel). */
export const SHIPMENT_CSV_HEADERS = [
  'Referenca',
  'Primalac',
  'Telefon',
  'Adresa',
  'Poštanski broj',
  'Mesto',
  'Država',
  'Otkupnina (RSD)',
  'Vrednost (RSD)',
  'Broj paketa',
  'Masa (kg)',
  'Sadržaj',
  'Napomena',
  'Email',
] as const

export function shipmentCsvRow(
  s: Shipment,
): Record<(typeof SHIPMENT_CSV_HEADERS)[number], unknown> {
  return {
    Referenca: s.reference,
    Primalac: s.recipient,
    Telefon: s.phone,
    Adresa: s.street,
    'Poštanski broj': s.postalCode,
    Mesto: s.city,
    Država: s.country,
    'Otkupnina (RSD)': s.cod,
    'Vrednost (RSD)': s.value,
    'Broj paketa': 1,
    'Masa (kg)': s.weightKg,
    Sadržaj: s.contents,
    Napomena: s.note,
    Email: s.email,
  }
}
