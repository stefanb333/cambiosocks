import { isStaff } from '@/access'
import {
  bexConfigured,
  cancelShipment,
  createShipment,
  labelPdf,
  orderStatusFor,
  shipmentHistory,
  shipmentRequest,
} from '@/lib/bex'
import { COMPANY } from '@/lib/company'
import { toCsv } from '@/lib/csv'
import { esc } from '@/lib/email/send'
import {
  SHIPMENT_CSV_HEADERS,
  shipmentCsvRow,
  shipmentFromOrder,
  shipmentText,
  type Shipment,
} from '@/lib/orders/shipment'
import type { Order } from '@/payload-types'
import type { Endpoint, PayloadRequest } from 'payload'

/** Statusi koji čekaju slanje (izvoz za kurira). */
const TO_SHIP = ['nova', 'potvrdjena']

const forbidden = () => Response.json({ message: 'Nemate dozvolu za ovu akciju.' }, { status: 403 })

async function orderById(req: PayloadRequest): Promise<Order | null> {
  const id = Number(req.routeParams?.id)
  if (!id) return null
  return req.payload
    .findByID({ collection: 'orders', id, depth: 0, overrideAccess: true })
    .catch(() => null)
}

/** BEX broj pošiljke čuva se u polju "Broj pošiljke" (trackingNumber). */
const bexId = (order: Order) => {
  const n = Number(String(order.trackingNumber ?? '').replace(/\D/g, ''))
  return Number.isFinite(n) && n > 0 ? n : null
}

const errorJson = (e: unknown, status = 502) =>
  Response.json({ message: e instanceof Error ? e.message : String(e) }, { status })

const staffEmail = (req: PayloadRequest) =>
  (req.user as { email?: string } | null)?.email ?? 'sistem'

const appendNote = (order: Order, line: string) =>
  [order.internalNote, line].filter(Boolean).join('\n')

/** Osvežava status porudžbine prema BEX statusu (Poslata, Isporučena). */
async function syncOrder(req: PayloadRequest, order: Order) {
  const id = bexId(order)
  if (!id) return { order: order.name, changedTo: null, events: [], prediction: '' }
  const history = await shipmentHistory(id)
  const last = history.events[history.events.length - 1]
  const next = orderStatusFor(history.events, order.status ?? 'nova')
  if (next)
    await req.payload.update({
      collection: 'orders',
      id: order.id,
      overrideAccess: true,
      data: { status: next, statusNote: `BEX: ${last?.name || 'promena statusa'}` } as never,
    })
  return {
    order: order.name,
    changedTo: next,
    events: history.events,
    prediction: history.prediction,
  }
}

/** Jedna adresnica (nalepnica 100x150 mm): pošiljalac, primalac, otkupnina, referenca. */
function labelCard(s: Shipment): string {
  const row = (label: string, value: string) =>
    value ? `<p><span>${esc(label)}</span><strong>${esc(value)}</strong></p>` : ''
  return `<div class="label">
  <div class="from"><h2>Pošiljalac</h2>${esc(COMPANY.name)}<br>${esc(COMPANY.street)}, ${esc(COMPANY.city)}<br>${esc(COMPANY.shippingPhone)}</div>
  <div class="to"><h2>Primalac</h2><div class="name">${esc(s.recipient)}</div>${esc(s.street)}<br>${esc(s.postalCode)} ${esc(s.city)}<br>Tel: ${esc(s.phone)}</div>
  <div class="cod"><small>Otkupnina</small>${s.cod ? `${s.cod} RSD` : 'NEMA (plaćeno)'}</div>
  <div class="meta">
    ${row('Sadržaj', s.contents)}
    ${row('Masa (procena)', `${s.weightKg} kg`)}
    ${row('Napomena', s.note)}
  </div>
  <div class="ref">${esc(s.reference)}</div>
</div>`
}

/**
 * Dokument za štampu na slip (termalnom) štampaču: svaka adresnica je zasebna strana
 * 100x150 mm. Jedna porudžbina: prozor za štampu se otvara sam. Spisak za slanje: prvo se
 * kvačicama biraju adresnice, štampaju se samo izabrane.
 */
function labelDocument(shipments: Shipment[]): string {
  const single = shipments.length === 1
  const title = single ? `Adresnica ${shipments[0].reference}` : `Adresnice (${shipments.length})`
  const toolbar = single
    ? `<div class="bar no-print"><button onclick="print()">Odštampaj</button> Format nalepnice 100x150 mm.</div>`
    : `<div class="bar no-print"><button id="print" onclick="print()">Odštampaj izabrane</button>
<button data-all="1">Izaberi sve</button> <button data-all="">Poništi sve</button>
<span id="count"></span> Svaka adresnica ide na svoju nalepnicu 100x150 mm.</div>`
  const cards = single
    ? labelCard(shipments[0])
    : shipments
        .map(
          (s) => `<div class="item">
<label class="pick no-print"><input type="checkbox" checked> Štampaj ${esc(s.reference)}, ${esc(s.recipient)}</label>
${labelCard(s)}
</div>`,
        )
        .join('\n')
  const script = single
    ? `window.addEventListener('load', () => setTimeout(() => print(), 300))`
    : `const boxes = [...document.querySelectorAll('.pick input')]
const update = () => {
  for (const b of boxes) b.closest('.item').classList.toggle('off', !b.checked)
  const n = boxes.filter((b) => b.checked).length
  document.getElementById('count').textContent = 'Izabrano: ' + n + ' od ' + boxes.length + '.'
  document.getElementById('print').disabled = !n
}
for (const b of boxes) b.addEventListener('change', update)
for (const btn of document.querySelectorAll('[data-all]'))
  btn.addEventListener('click', () => {
    for (const b of boxes) b.checked = Boolean(btn.dataset.all)
    update()
  })
update()`
  return `<!doctype html>
<html lang="sr"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
  @page { size: 100mm 150mm; margin: 6mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #000; margin: 0; }
  .label { width: 88mm; min-height: 138mm; border: 1.5px solid #000; padding: 5mm; display: flex; flex-direction: column; gap: 4mm; }
  h2 { font-size: 9pt; text-transform: uppercase; letter-spacing: .05em; margin: 0 0 1.5mm; color: #444; }
  .to { font-size: 14pt; line-height: 1.3; }
  .to .name { font-size: 17pt; font-weight: 700; }
  .from { font-size: 9pt; line-height: 1.35; border-bottom: 1px dashed #000; padding-bottom: 3mm; }
  .cod { border: 2px solid #000; padding: 3mm; text-align: center; font-size: 15pt; font-weight: 700; }
  .cod small { display: block; font-size: 8pt; font-weight: 400; text-transform: uppercase; letter-spacing: .05em; }
  .meta p { display: flex; justify-content: space-between; gap: 3mm; margin: 0 0 1mm; font-size: 9pt; }
  .meta span { color: #444; }
  .ref { margin-top: auto; text-align: center; font-size: 20pt; font-weight: 700; letter-spacing: .04em; }
  .bar { position: sticky; top: 0; background: #fff; padding: 4mm 0; font: 14px Arial; }
  .pick { display: block; padding: 4mm 0 2mm; font: 700 14px Arial; cursor: pointer; }
  .item.off .label { opacity: .35; }
  @media print {
    .no-print, .item.off { display: none; }
    .item:not(.off) ~ .item:not(.off) { page-break-before: always; break-before: page; }
  }
</style></head>
<body>
${toolbar}
${cards}
<script>${script}</script>
</body></html>`
}

/**
 * Kurirska služba (D-079): podaci za pošiljku iz porudžbine, bez prepisivanja.
 * - GET /api/orders/courier-csv: porudžbine koje čekaju slanje (Nova, Potvrđena), za uvoz u BEX
 * - GET /api/orders/:id/courier: tekst i podaci za blok na porudžbini u adminu
 * - GET /api/orders/:id/label: adresnica za štampu
 */
export const orderEndpoints: Endpoint[] = [
  {
    path: '/courier-csv',
    method: 'get',
    handler: async (req) => {
      if (!isStaff({ req })) return forbidden()
      const { docs } = await req.payload.find({
        collection: 'orders',
        where: { status: { in: TO_SHIP } },
        sort: 'createdAt',
        pagination: false,
        depth: 0,
        overrideAccess: true,
      })
      const csv = toCsv(
        SHIPMENT_CSV_HEADERS,
        docs.map((o) => shipmentCsvRow(shipmentFromOrder(o))),
      )
      return new Response(csv, {
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': `attachment; filename="cambio-kurir-${new Date().toISOString().slice(0, 10)}.csv"`,
          'cache-control': 'no-store',
        },
      })
    },
  },
  {
    // Sve adresnice za porudžbine koje čekaju slanje, jedna za drugom, za slip štampač (D-097).
    path: '/labels',
    method: 'get',
    handler: async (req) => {
      if (!isStaff({ req })) return forbidden()
      const { docs } = await req.payload.find({
        collection: 'orders',
        where: { status: { in: TO_SHIP } },
        sort: 'createdAt',
        pagination: false,
        depth: 0,
        overrideAccess: true,
      })
      if (!docs.length) {
        return new Response(
          `<!doctype html><meta charset="utf-8"><p style="font:16px Arial;padding:24px">Nema porudžbina koje čekaju slanje.</p>`,
          { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
        )
      }
      return new Response(labelDocument(docs.map(shipmentFromOrder)), {
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
      })
    },
  },
  {
    path: '/:id/courier',
    method: 'get',
    handler: async (req) => {
      if (!isStaff({ req })) return forbidden()
      const order = await orderById(req)
      if (!order) return Response.json({ message: 'Porudžbina nije pronađena.' }, { status: 404 })
      const shipment = shipmentFromOrder(order)
      return Response.json(
        { shipment, text: shipmentText(shipment) },
        { headers: { 'cache-control': 'no-store' } },
      )
    },
  },
  {
    path: '/:id/label',
    method: 'get',
    handler: async (req) => {
      if (!isStaff({ req })) return forbidden()
      const order = await orderById(req)
      if (!order) return new Response('Porudžbina nije pronađena.', { status: 404 })
      return new Response(labelDocument([shipmentFromOrder(order)]), {
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
      })
    },
  },
  {
    // BEX blok na porudžbini: pregled adrese iz BEX adresara pre najave ili broj pošiljke posle
    path: '/:id/bex',
    method: 'get',
    handler: async (req) => {
      if (!isStaff({ req })) return forbidden()
      const order = await orderById(req)
      if (!order) return Response.json({ message: 'Porudžbina nije pronađena.' }, { status: 404 })
      const headers = { 'cache-control': 'no-store' }
      if (!bexConfigured()) return Response.json({ configured: false }, { headers })
      const shipmentId = bexId(order)
      if (shipmentId) return Response.json({ configured: true, shipmentId }, { headers })
      try {
        const { address, warnings, cod } = await shipmentRequest(order)
        return Response.json(
          { configured: true, shipmentId: null, address, warnings, cod },
          { headers },
        )
      } catch (e) {
        return errorJson(e)
      }
    },
  },
  {
    path: '/:id/bex/create',
    method: 'post',
    handler: async (req) => {
      if (!isStaff({ req })) return forbidden()
      const order = await orderById(req)
      if (!order) return Response.json({ message: 'Porudžbina nije pronađena.' }, { status: 404 })
      if (bexId(order))
        return Response.json({ message: 'Pošiljka je već najavljena.' }, { status: 409 })
      if (order.status === 'otkazana')
        return Response.json({ message: 'Porudžbina je otkazana.' }, { status: 409 })
      try {
        const shipmentId = await createShipment(order)
        await req.payload.update({
          collection: 'orders',
          id: order.id,
          overrideAccess: true,
          context: { skipEmails: true },
          data: {
            trackingNumber: String(shipmentId),
            ...(order.status === 'nova'
              ? { status: 'potvrdjena', statusNote: 'BEX pošiljka najavljena' }
              : {}),
            internalNote: appendNote(
              order,
              `BEX pošiljka ${shipmentId} najavljena (${staffEmail(req)}).`,
            ),
          } as never,
        })
        return Response.json({ shipmentId })
      } catch (e) {
        return errorJson(e)
      }
    },
  },
  {
    path: '/:id/bex/cancel',
    method: 'post',
    handler: async (req) => {
      if (!isStaff({ req })) return forbidden()
      const order = await orderById(req)
      const shipmentId = order ? bexId(order) : null
      if (!order || !shipmentId)
        return Response.json({ message: 'Porudžbina nema BEX pošiljku.' }, { status: 404 })
      try {
        await cancelShipment(shipmentId)
        await req.payload.update({
          collection: 'orders',
          id: order.id,
          overrideAccess: true,
          context: { skipEmails: true },
          data: {
            trackingNumber: '',
            internalNote: appendNote(
              order,
              `BEX pošiljka ${shipmentId} stornirana (${staffEmail(req)}).`,
            ),
          } as never,
        })
        return Response.json({ ok: true })
      } catch (e) {
        return errorJson(e)
      }
    },
  },
  {
    path: '/:id/bex/label',
    method: 'get',
    handler: async (req) => {
      if (!isStaff({ req })) return forbidden()
      const order = await orderById(req)
      const shipmentId = order ? bexId(order) : null
      if (!order || !shipmentId)
        return new Response('Porudžbina nema BEX pošiljku.', { status: 404 })
      try {
        const size = req.searchParams.get('format') === 'a4' ? 4 : 6
        const pdf = await labelPdf(shipmentId, size)
        return new Response(pdf as BodyInit, {
          headers: {
            'content-type': 'application/pdf',
            'content-disposition': `inline; filename="bex-${shipmentId}.pdf"`,
            'cache-control': 'no-store',
          },
        })
      } catch (e) {
        return new Response(e instanceof Error ? e.message : 'Greška', { status: 502 })
      }
    },
  },
  {
    path: '/:id/bex/status',
    method: 'post',
    handler: async (req) => {
      if (!isStaff({ req })) return forbidden()
      const order = await orderById(req)
      if (!order) return Response.json({ message: 'Porudžbina nije pronađena.' }, { status: 404 })
      try {
        return Response.json(await syncOrder(req, order))
      } catch (e) {
        return errorJson(e)
      }
    },
  },
  {
    // Automatsko osvežavanje statusa (Netlify zakazana funkcija ili osoblje): potvrđene i
    // poslate porudžbine sa BEX brojem.
    path: '/bex-sync',
    method: 'post',
    handler: async (req) => {
      const secret = process.env.REVALIDATE_SECRET
      const auth = req.headers.get('authorization')
      if (!isStaff({ req }) && !(secret && auth === `Bearer ${secret}`)) return forbidden()
      if (!bexConfigured()) return Response.json({ message: 'BEX nije podešen.' }, { status: 503 })
      const { docs } = await req.payload.find({
        collection: 'orders',
        where: {
          and: [
            { status: { in: ['potvrdjena', 'poslata'] } },
            { trackingNumber: { exists: true } },
            { trackingNumber: { not_equals: '' } },
          ],
        },
        depth: 0,
        limit: 200,
        overrideAccess: true,
      })
      const results = []
      for (const order of docs) {
        try {
          const r = await syncOrder(req, order)
          results.push({ order: r.order, changedTo: r.changedTo })
        } catch (e) {
          results.push({ order: order.name, error: e instanceof Error ? e.message : String(e) })
        }
      }
      return Response.json({ checked: docs.length, results })
    },
  },
]
