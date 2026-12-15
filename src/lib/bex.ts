import type { Payload } from 'payload'
import { norm } from '@/lib/bex-labels'
import { COMPANY } from '@/lib/company'
import { shipmentFromOrder, variantGrams } from '@/lib/orders/shipment'
import type { Order } from '@/payload-types'

/**
 * BEX Express API (https://bexexpress.rs/DevDocumentation): najava pošiljke iz porudžbine,
 * adresnica (PDF), storniranje i statusi. Ključ i KlijentID su u env (BEX_API_TOKEN,
 * BEX_CLIENT_ID), nikad u kodu: repozitorijum je javan.
 *
 * Adresa kupca se upari sa BEX adresarom (mesto i ulica po ID-ju), jer BEX tako izbegava da
 * pošiljka završi kod operatera na ispravci, a adresnica se ne može štampati dok adresa nije ispravna.
 * BEX nema test okruženje: svaka najava je prava pošiljka (može se stornirati).
 */

const SHIP_API = 'https://api.bex.rs:62503/ship/api/Ship'
const INTEGRATIONS = 'https://integrations.bexexpress.rs/api'

export { norm }

export const bexConfigured = () => Boolean(process.env.BEX_API_TOKEN && process.env.BEX_CLIENT_ID)

const num = (v: string | undefined, fallback: number) => {
  const n = Number(v)
  return Number.isFinite(n) && v !== undefined && v !== '' ? n : fallback
}

async function bex<T>(url: string, init: RequestInit = {}): Promise<T> {
  const token = process.env.BEX_API_TOKEN
  if (!token) throw new Error('BEX nije podešen (BEX_API_TOKEN).')
  const res = await fetch(url, {
    ...init,
    cache: 'no-store',
    signal: AbortSignal.timeout(30_000),
    headers: {
      'X-AUTH-TOKEN': token,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init.headers ?? {}),
    },
  })
  const text = await res.text()
  let body: unknown = text
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    /* odgovor nije JSON */
  }
  if (!res.ok) {
    const msg =
      (body as { message?: string } | null)?.message ?? (typeof body === 'string' ? body : '')
    throw new Error(`BEX ${res.status}: ${String(msg).slice(0, 300) || 'greška'}`)
  }
  return body as T
}

// ---------- Adresar ----------

export type Settlement = { id: number; name: string; zip: string; municipalityId: number }
export type Street = { id: number; name: string; oldName: string; settlementId: number }

const DAY = 24 * 60 * 60 * 1000
let settlementsCache: { at: number; data: Settlement[] } | null = null
const streetsCache = new Map<number, { at: number; data: Street[] }>()

export async function settlements(): Promise<Settlement[]> {
  if (settlementsCache && Date.now() - settlementsCache.at < DAY) return settlementsCache.data
  const data = await bex<Settlement[]>(`${INTEGRATIONS}/Addresses/Settlements?municipalityId=0`)
  settlementsCache = { at: Date.now(), data }
  return data
}

let municipalitiesCache: { at: number; data: { id: number; name: string }[] } | null = null

export async function municipalities(): Promise<{ id: number; name: string }[]> {
  if (municipalitiesCache && Date.now() - municipalitiesCache.at < DAY)
    return municipalitiesCache.data
  const data = await bex<{ id: number; name: string }[]>(`${INTEGRATIONS}/Addresses/Municipalities`)
  municipalitiesCache = { at: Date.now(), data }
  return data
}

export async function streets(settlementId: number): Promise<Street[]> {
  const hit = streetsCache.get(settlementId)
  if (hit && Date.now() - hit.at < DAY) return hit.data
  const data = await bex<Street[]>(`${INTEGRATIONS}/Addresses/Streets?settlementId=${settlementId}`)
  streetsCache.set(settlementId, { at: Date.now(), data })
  return data
}

/** "Pante Gajića 22a" -> ulica, broj i dodatak broja (ulaz, slovo). "bb" -> broj 0. */
export function splitStreet(address1: string) {
  const s = address1.trim().replace(/\s+/g, ' ')
  const bb = s.match(/^(.*?)[\s,]+(bb|b\.b\.)$/i)
  if (bb) return { street: bb[1], number: 0, extra: 'bb' }
  const m = s.match(/^(.*?\D)[\s,]*(\d+)\s*([a-zA-Z]?(?:\s*[/-]\s*\S+)?)\s*$/)
  if (!m) return { street: s, number: 0, extra: '' }
  return {
    street: m[1].replace(/[\s,]+$/, ''),
    number: Number(m[2]),
    extra: m[3].replace(/\s+/g, ''),
  }
}

export type BexAddress = {
  /** 1 = nazivi mesta i ulice, 2 = ID mesta i naziv ulice, 3 = ID mesta i ID ulice */
  adressType: 1 | 2 | 3
  municipality: number
  place: string
  street: string
  houseNumber: number
  apartment: string
  /** Šta je pronađeno u BEX adresaru (za prikaz u adminu). */
  matchedPlace: string | null
  matchedStreet: string | null
  warnings: string[]
}

/** Varijante naziva ulice: zvanični, stari, bez zagrade i "(28.) NOVEMBRA" -> "28 NOVEMBRA". */
function streetVariants(s: Street) {
  const short = /\(([^)]+)\)/.test(s.name) ? norm(s.name.replace(/^[^(]*\(([^)]+)\)/, '$1')) : ''
  return [
    norm(s.name),
    norm(s.oldName ?? ''),
    norm(s.name.replace(/\([^)]*\)/g, '')),
    short,
  ].filter(Boolean)
}

/** Reči skraćene na 4 slova, da padeži ne smetaju: "KNEZ MIHAILOVA" ~ "KNEZA MIHAILA". */
const stems = (s: string) => s.split(' ').map((w) => (/^\d/.test(w) ? w : w.slice(0, 4)))

function matchStreet(list: Street[], key: string): Street | undefined {
  const exact = list.find((s) => streetVariants(s).includes(key))
  if (exact) return exact
  const k = stems(key).join(' ')
  const loose = list.filter((s) => streetVariants(s).some((v) => stems(v).join(' ') === k))
  return loose.length === 1 ? loose[0] : undefined
}

export async function resolveAddress(a: {
  address1?: string | null
  address2?: string | null
  postalCode?: string | null
  city?: string | null
}): Promise<BexAddress> {
  const warnings: string[] = []
  const { street, number, extra } = splitStreet(a.address1 ?? '')
  // "stan 12, sprat 3" -> "12/3": BEX polje Apartment ima 8 znakova, reči se izbacuju
  const unit = (a.address2 ?? '')
    .replace(/\b(stan|st|sprat|sp|ulaz|ul|br|broj)\b\.?/gi, ' ')
    .split(/[\s,;]+/)
    .filter(Boolean)
    .join('/')
  const fullApartment = [extra, unit].filter(Boolean).join('/')
  const apartment = fullApartment.slice(0, 8)
  if (fullApartment.length > 8)
    warnings.push('Stan/sprat je duži od 8 znakova, skraćen je na adresnici.')
  if (!number && extra !== 'bb') warnings.push('U adresi nije pronađen kućni broj.')

  const zip = (a.postalCode ?? '').replace(/\D/g, '')
  const city = norm(a.city ?? '')
  const all = await settlements()
  // Veliki gradovi su u BEX adresaru podeljeni po opštinama ("NIŠ-MEDIJANA", "BEOGRAD-ZEMUN"),
  // a njihovi poštanski brojevi nisu uvek isti kao stvarni. Zato se gleda ceo grad.
  const group = city
    ? all.filter((s) => {
        const n = norm(s.name)
        return n === city || n.startsWith(`${city} `) || n.endsWith(` ${city}`)
      })
    : []
  const candidates = [...group.filter((s) => s.zip === zip), ...group.filter((s) => s.zip !== zip)]
  if (!candidates.length) {
    const byZip = all.filter((s) => s.zip === zip)
    if (byZip.length === 1) candidates.push(byZip[0])
  }
  // Kupac je izabrao deo grada ("Beograd – Zemun"): ako ulica nije tu, traži se i u ostalim
  // delovima istog grada (BEOGRAD-*), pa izabrani deo ostaje prvi.
  for (const c of [...candidates]) {
    const dash = c.name.indexOf('-')
    if (dash < 1) continue
    const prefix = c.name.slice(0, dash + 1)
    for (const s of all)
      if (s.name.startsWith(prefix) && !candidates.includes(s)) candidates.push(s)
  }

  const key = norm(street)
  let place = candidates[0]
  let found: Street | undefined
  if (key)
    for (const c of candidates.slice(0, 12)) {
      found = matchStreet(await streets(c.id), key)
      if (found) {
        place = c
        break
      }
    }

  const base = { houseNumber: number, apartment, warnings }
  if (!place) {
    warnings.push('Mesto nije pronađeno u BEX adresaru; šalje se kako je kupac upisao.')
    return {
      ...base,
      adressType: 1,
      municipality: 0,
      place: (a.city ?? '').slice(0, 45),
      street: street.slice(0, 50),
      matchedPlace: null,
      matchedStreet: null,
    }
  }
  if (found)
    return {
      ...base,
      adressType: 3,
      municipality: place.municipalityId,
      place: String(place.id),
      street: String(found.id),
      matchedPlace: `${place.name} (${place.zip})`,
      matchedStreet: found.name,
    }
  if (key)
    warnings.push('Ulica nije pronađena u BEX adresaru; šalje se naziv kako je kupac upisao.')
  return {
    ...base,
    adressType: 2,
    municipality: place.municipalityId,
    place: String(place.id),
    street: street.slice(0, 50),
    matchedPlace: `${place.name} (${place.zip})`,
    matchedStreet: null,
  }
}

// ---------- Pošiljka ----------

const emptyTask = {
  Type: 0,
  NameType: 0,
  Name1: '',
  Name2: '',
  TaxId: '',
  AdressType: 1,
  Municipalities: 0,
  Place: '',
  Street: '',
  HouseNumber: 0,
  Apartment: '',
  ContactPerson: '',
  Phone: '',
  Date: '',
  TimeFrom: '',
  TimeTo: '',
  PreNotification: 0,
  Comment: '',
  ParcelShop: 0,
}

/** Ime i prezime: BEX traži prezime (Name1) i ime (Name2) odvojeno. */
function splitName(full: string) {
  const parts = full.trim().split(/\s+/)
  if (parts.length < 2) return { first: '', last: full.trim() }
  return { first: parts.slice(0, -1).join(' '), last: parts[parts.length - 1] }
}

export async function shipmentRequest(order: Order, payload: Payload) {
  const s = shipmentFromOrder(order, await variantGrams(payload, [order]))
  const address = await resolveAddress(order.shippingAddress ?? {})
  const { first, last } = splitName(s.recipient)
  const cod = Math.round(s.cod)
  const account = process.env.BEX_COD_ACCOUNT ?? ''
  const shipment = {
    shipmentId: 0,
    serviceSpeed: num(process.env.BEX_SERVICE_SPEED, 1),
    shipmentType: 1,
    shipmentCategory: num(process.env.BEX_SHIPMENT_CATEGORY, 1),
    shipmentWeight: Math.max(1, Math.round(s.weightKg)),
    totalPackages: 1,
    invoiceAmount: 0,
    // Šifra iz BEX šifarnika (bexexpress.rs/api/ShipmentContents): 11 = "Garderoba" (čarape).
    shipmentContents: num(process.env.BEX_SHIPMENT_CONTENTS, 11),
    commentPublic: `${s.reference} · ${s.contents}`.slice(0, 255),
    commentPrivate: s.reference.slice(0, 255),
    personalDelivery: false,
    returnSignedInvoices: false,
    returnSignedConfirmation: false,
    returnPackage: false,
    // 6 = troškove plaća pošiljalac preko ugovora (dostava je besplatna za kupca)
    payType: num(process.env.BEX_PAY_TYPE, 6),
    insuranceAmount: 0,
    payToSender: cod,
    payToSenderViaAccount: cod > 0 && Boolean(account),
    sendersAccountNumber: cod > 0 ? account.slice(0, 50) : '',
    bankTransferComment: cod > 0 ? s.reference.replace(/\D/g, '').slice(-5) : '',
    tasks: [
      {
        ...emptyTask,
        Type: 1,
        NameType: 3,
        Name1: String(process.env.BEX_CLIENT_ID ?? ''),
        Phone: COMPANY.shippingPhone,
      },
      {
        ...emptyTask,
        Type: 2,
        NameType: 1,
        Name1: last.slice(0, 50),
        Name2: first.slice(0, 50),
        AdressType: address.adressType,
        Municipalities: address.municipality,
        Place: address.place,
        Street: address.street,
        HouseNumber: address.houseNumber,
        Apartment: address.apartment,
        ContactPerson: s.recipient.slice(0, 50),
        Phone: s.phone.slice(0, 50),
        Comment: s.note.slice(0, 255),
      },
    ],
    reports: [],
  }
  const warnings = [...address.warnings]
  if (cod > 100_000) warnings.push('Otkupnina je veća od 100.000 RSD, BEX je neće prihvatiti.')
  if (cod > 0 && !account) warnings.push('Nije unet tekući račun za otkupninu (BEX_COD_ACCOUNT).')
  if (!s.phone) warnings.push('Porudžbina nema telefon primaoca.')
  return { body: { shipmentslist: [shipment] }, address, warnings, cod }
}

type PostResult = {
  shipmentsResultList?: { state: boolean; shipmentId: number; err: string }[]
  reqstate?: boolean
  reqerr?: string
}

/** Najavljuje pošiljku i vraća BEX broj pošiljke. */
export async function createShipment(order: Order, payload: Payload): Promise<number> {
  const { body } = await shipmentRequest(order, payload)
  const res = await bex<PostResult>(`${SHIP_API}/postShipments`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
  const r = res?.shipmentsResultList?.[0]
  if (!res?.reqstate || !r?.state || !r.shipmentId)
    throw new Error(r?.err || res?.reqerr || 'BEX nije prihvatio pošiljku.')
  return r.shipmentId
}

export async function cancelShipment(shipmentId: number) {
  const res = await bex<{ state: boolean; err: string }>(`${SHIP_API}/deleteShipments`, {
    method: 'POST',
    body: JSON.stringify({ shipmentid: shipmentId, mtype: 1, lang: 15 }),
  })
  if (!res?.state) throw new Error(res?.err || 'BEX nije stornirao pošiljku.')
}

/** Adresnica kao PDF. pageSize 6 = A6 nalepnica, 4 = A4 (četiri po strani). */
export async function labelPdf(shipmentId: number, pageSize: number = 6): Promise<Uint8Array> {
  const res = await bex<{ state: boolean; parcelLabel?: string; err?: string | null }>(
    `${INTEGRATIONS}/Shipments/getLabelWithProperties?pageSize=${pageSize}&pagePosition=0&shipmentId=${shipmentId}&parcelNo=0`,
  )
  if (!res?.state || !res.parcelLabel) throw new Error(res?.err || 'BEX nije vratio adresnicu.')
  return Uint8Array.from(Buffer.from(res.parcelLabel, 'base64'))
}

export type BexEvent = { code: number; name: string; at: string; location: string }

/** Kodovi statusa (BEX dokumentacija). */
export const BEX_STATUS = {
  REGISTERED: 1,
  PICKED_UP: 11,
  DELIVERED: 21,
  RETURN_TO_SENDER: 25,
  RETURNED: 30,
} as const

const pickKey = (o: Record<string, unknown>, ...keys: string[]) => {
  for (const k of Object.keys(o)) if (keys.includes(k.toLowerCase())) return o[k]
  return undefined
}

export async function shipmentHistory(
  shipmentId: number,
): Promise<{ events: BexEvent[]; prediction: string }> {
  const res = await bex<Record<string, unknown>>(
    `${INTEGRATIONS}/Shipments/shipmentHistory?trackingValue=${shipmentId}`,
  )
  const list = (pickKey(res, 'listshipmenthistory') as Record<string, unknown>[] | undefined) ?? []
  const events = list
    .map((e) => ({
      code: Number(pickKey(e, 'scancode', 'statuscode') ?? 0),
      name: String(pickKey(e, 'statusname') ?? ''),
      at: String(pickKey(e, 'timestamp', 'statusdate') ?? ''),
      location: String(pickKey(e, 'statuslocation') ?? ''),
    }))
    .sort((x, y) => (x.at < y.at ? -1 : x.at > y.at ? 1 : 0))
  return { events, prediction: String(pickKey(res, 'eventprediction') ?? '') }
}

/** Status porudžbine koji odgovara poslednjem BEX statusu (ili null ako ne treba menjati). */
export function orderStatusFor(events: BexEvent[], current: string): string | null {
  const codes = new Set(events.map((e) => e.code))
  if (codes.has(BEX_STATUS.DELIVERED) && current !== 'isporucena') return 'isporucena'
  if (
    (codes.has(BEX_STATUS.PICKED_UP) || events.some((e) => e.code > BEX_STATUS.REGISTERED)) &&
    ['nova', 'potvrdjena'].includes(current) &&
    !codes.has(BEX_STATUS.RETURNED)
  )
    return 'poslata'
  return null
}
