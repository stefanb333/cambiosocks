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
import { autoAnnounce } from '@/lib/bex-auto'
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
    // Dijagnostika: dimenzije BEX adresnice za svaki format (pageSize), da se izabere pravi za slip štampač.
    path: '/:id/bex/label-info',
    method: 'get',
    handler: async (req) => {
      const secret = process.env.REVALIDATE_SECRET
      const auth = req.headers.get('authorization')
      if (!isStaff({ req }) && !(secret && auth === `Bearer ${secret}`)) return forbidden()
      const order = await orderById(req)
      const shipmentId = order ? bexId(order) : null
      if (!order || !shipmentId)
        return Response.json({ message: 'Porudžbina nema BEX pošiljku.' }, { status: 404 })
      const out = []
      for (let size = 1; size <= 10; size++) {
        try {
          const text = Buffer.from(await labelPdf(shipmentId, size)).toString('latin1')
          out.push({
            size,
            mediaBox: [...text.matchAll(/\/MediaBox\s*\[([^\]]+)\]/g)].map((m) => m[1].trim()),
            rotate: [...text.matchAll(/\/Rotate\s+(\d+)/g)].map((m) => m[1]),
            pages: (text.match(/\/Type\s*\/Page[^s]/g) ?? []).length,
          })
        } catch (e) {
          out.push({ size, error: e instanceof Error ? e.message : String(e) })
        }
      }
      return Response.json(out)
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
  {
    // Sigurnosna mreža za automatsku najavu: nove porudžbine bez BEX broja, starije od 2 minuta
    // (zakazana funkcija bex-auto na 5 minuta). Porudžbine koje je automatika već preskočila
    // ili odbila (napomena "BEX automatska najava") ostaju osoblju.
    path: '/bex-auto',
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
            { status: { equals: 'nova' } },
            { createdAt: { less_than: new Date(Date.now() - 2 * 60_000).toISOString() } },
            // Samo sveže porudžbine: stare nove porudžbine se ne najavljuju same
            { createdAt: { greater_than: new Date(Date.now() - 24 * 3600_000).toISOString() } },
          ],
        },
        sort: '-createdAt',
        depth: 0,
        limit: 50,
        overrideAccess: true,
      })
      const todo = docs.filter(
        (o) => !o.trackingNumber && !(o.internalNote ?? '').includes('BEX automatska najava'),
      )
      const results = []
      for (const order of todo)
        results.push({ order: order.name, result: await autoAnnounce(req.payload, order) })
      return Response.json({ checked: todo.length, results })
    },
  },
  {
    // Red za automatsko štampanje: najavljene porudžbine (imaju BEX adresnicu) koje još nisu štampane.
    path: '/print-queue',
    method: 'get',
    handler: async (req) => {
      if (!isStaff({ req })) return forbidden()
      const { docs } = await req.payload.find({
        collection: 'orders',
        where: {
          and: [
            { status: { in: TO_SHIP } },
            { trackingNumber: { exists: true } },
            { trackingNumber: { not_equals: '' } },
            { labelPrinted: { not_equals: true } },
          ],
        },
        sort: 'createdAt',
        depth: 0,
        limit: 20,
        overrideAccess: true,
      })
      return Response.json(
        { orders: docs.map((o) => ({ id: o.id, name: o.name })) },
        { headers: { 'cache-control': 'no-store' } },
      )
    },
  },
  {
    path: '/:id/printed',
    method: 'post',
    handler: async (req) => {
      if (!isStaff({ req })) return forbidden()
      const order = await orderById(req)
      if (!order) return Response.json({ message: 'Porudžbina nije pronađena.' }, { status: 404 })
      await req.payload.update({
        collection: 'orders',
        id: order.id,
        overrideAccess: true,
        context: { skipEmails: true },
        data: { labelPrinted: true } as never,
      })
      return Response.json({ ok: true })
    },
  },
  {
    // Stranica koja ostaje otvorena u pregledaču na računaru sa štampačem i sama štampa nove adresnice.
    path: '/auto-print',
    method: 'get',
    handler: async (req) => {
      if (!isStaff({ req }))
        return new Response(
          `<!doctype html><meta charset="utf-8"><p style="font:16px Arial;padding:24px">Prvo se prijavite u admin (/admin), pa ponovo otvorite ovu stranicu.</p>`,
          { status: 403, headers: { 'content-type': 'text/html; charset=utf-8' } },
        )
      return new Response(autoPrintPage(), {
        headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },
      })
    },
  },
]

function autoPrintPage(): string {
  return `<!doctype html>
<html lang="sr"><head><meta charset="utf-8"><title>Automatska štampa adresnica</title>
<style>
  body { font: 16px Arial, sans-serif; margin: 0; padding: 24px; max-width: 640px; }
  h1 { font-size: 20px; margin: 0 0 8px; }
  #state { font-size: 18px; font-weight: 700; padding: 12px 14px; border-radius: 8px; background: #e8f7ee; color: #0a6b34; margin: 12px 0; }
  #state.err { background: #fdecea; color: #a1281c; }
  ul { padding-left: 18px; color: #333; }
  button { font: 14px Arial; padding: 8px 12px; }
  small { color: #555; }
  #sheet { display: none; }
  @page { size: 100mm 150mm; margin: 0; }
  @media print {
    body { padding: 0; max-width: none; }
    body > *:not(#sheet) { display: none !important; }
    #sheet { display: block; }
    #sheet img { display: block; width: 100mm; height: 150mm; object-fit: contain; object-position: center top; }
  }
</style>
<script src="https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js"></script>
</head><body>
<div id="sheet"><img id="lab" alt=""></div>
<h1>Automatska štampa adresnica</h1>
<small>Ostavite ovu stranicu otvorenu. Svaka nova porudžbina se najavi u BEX-u i njena adresnica se sama štampa.</small>
<div id="state">Pokrećem…</div>
<button id="pause">Pauziraj</button>
<label style="margin-left:12px"><input type="checkbox" id="flip"> Okreni adresnicu za 180° (ako izlazi naopako)</label>
<h3>Poslednje odštampano</h3>
<ul id="log"></ul>
<script>
let paused = false, busy = false
const state = document.getElementById('state')
const log = document.getElementById('log')
const set = (t, err) => { state.textContent = t; state.className = err ? 'err' : '' }
document.getElementById('pause').onclick = (e) => {
  paused = !paused
  e.target.textContent = paused ? 'Nastavi' : 'Pauziraj'
  set(paused ? 'Pauzirano: adresnice se ne štampaju.' : 'Čekam nove porudžbine…')
}
const flipBox = document.getElementById('flip')
flipBox.checked = localStorage.getItem('flip180') === '1'
flipBox.onchange = () => localStorage.setItem('flip180', flipBox.checked ? '1' : '0')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
// BEX adresnica (PDF) se pretvara u sliku i štampa kao obična stranica: to radi i bez prozora za štampu
async function labelImage(id) {
  const res = await fetch('/api/orders/' + id + '/bex/label', { cache: 'no-store' })
  if (!res.ok) throw new Error((await res.text()) || 'BEX adresnica nije dostupna')
  if (!window.pdfjsLib) throw new Error('Nije učitan PDF čitač (proverite internet)')
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await res.arrayBuffer()) }).promise
  const page = await pdf.getPage(1)
  const viewport = page.getViewport({ scale: 4 })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise
  // BEX adresnica je ležeća (A6, 148x105 mm), a slip uspravan: okreće se za 90° da ispuni ceo slip
  if (canvas.width <= canvas.height) return canvas.toDataURL('image/png')
  const flip = localStorage.getItem('flip180') === '1'
  const out = document.createElement('canvas')
  out.width = canvas.height
  out.height = canvas.width
  const c = out.getContext('2d')
  c.fillStyle = '#fff'
  c.fillRect(0, 0, out.width, out.height)
  c.translate(out.width / 2, out.height / 2)
  c.rotate(flip ? -Math.PI / 2 : Math.PI / 2)
  c.drawImage(canvas, -canvas.width / 2, -canvas.height / 2)
  return out.toDataURL('image/png')
}
async function printOne(o) {
  const img = document.getElementById('lab')
  img.src = await labelImage(o.id)
  await img.decode()
  window.print()
  await wait(2500)
  img.removeAttribute('src')
  const done = await fetch('/api/orders/' + o.id + '/printed', { method: 'POST' })
  if (!done.ok) throw new Error('Nije moguće označiti adresnicu kao odštampanu')
  const li = document.createElement('li')
  li.textContent = new Date().toLocaleTimeString('sr-RS') + '  ' + o.name
  log.prepend(li)
}
async function tick() {
  if (busy || paused) return
  busy = true
  try {
    const r = await fetch('/api/orders/print-queue', { cache: 'no-store' })
    if (r.status === 401 || r.status === 403) return set('Niste prijavljeni. Prijavite se u admin i osvežite stranicu.', true)
    if (!r.ok) return set('Greška servera (' + r.status + '), pokušavam ponovo…', true)
    const { orders } = await r.json()
    if (!orders.length) return set('Čekam nove porudžbine… (provera na svakih 15 sekundi)')
    for (const o of orders) {
      set('Štampam ' + o.name + '…')
      await printOne(o)
    }
    set('Čekam nove porudžbine…')
  } catch (e) {
    set('Greška: ' + (e && e.message ? e.message : e) + '. Pokušavam ponovo…', true)
  } finally {
    busy = false
  }
}
tick()
setInterval(tick, 15000)
</script>
</body></html>`
}
