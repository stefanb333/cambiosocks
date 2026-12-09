/**
 * Simulator opterećenja za Cambio prodavnicu (STAGING, nikada produkcija).
 *
 * Šalje dva toka saobraćaja:
 *  - posetioci: dolaze po `--visitors` u minuti, svaki prolazi početnu, kolekciju, nekoliko proizvoda,
 *    pretragu i proveru korpe (kao pregledač, bez statičkih fajlova koje na produkciji služi CDN);
 *  - porudžbine: dolaze po `--orders` u minuti, svaka prođe proizvod, korpu, stranicu za poručivanje i
 *    pravo slanje porudžbine (Next server akcija `placeOrder`, pouzeće).
 *
 * Pokretanje (server mora raditi, vidi docs/STAGING.md):
 *   node scripts/loadtest/run.mjs --base=http://localhost:3400 --visitors=100 --orders=20 --duration=120
 *
 * Opcije: --warmup=15 (sekundi zagrevanja, ne računa se), --think=4 (prosečna pauza posetioca u
 * sekundama), --pid=<PID servera> (uzorkuje CPU i memoriju), --label=naziv (ime izveštaja).
 * Zaštita: odbija da radi nad cambiosocks.com i svim adresama koje nisu localhost.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const arg = (name, def) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`))
  return hit ? hit.slice(name.length + 3) : def
}
const BASE = arg('base', 'http://localhost:3400').replace(/\/$/, '')
const VISITORS = Number(arg('visitors', 100))
const ORDERS = Number(arg('orders', 20))
const DURATION = Number(arg('duration', 120))
const WARMUP = Number(arg('warmup', 15))
const THINK = Number(arg('think', 4))
const PID = arg('pid', '')
const LABEL = arg('label', `v${VISITORS}-o${ORDERS}`)

const host = new URL(BASE).hostname
if (!['localhost', '127.0.0.1', '[::1]'].includes(host)) {
  console.error(`Odbijeno: ${host} nije lokalna adresa. Simulator radi samo nad lokalnim stagingom.`)
  process.exit(1)
}

// ---------- pomoćne ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const rnd = (a, b) => a + Math.random() * (b - a)
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
const think = () => sleep(rnd(0.5, 1.5) * THINK * 1000)

const t0 = Date.now()
const stats = new Map() // label -> { ms: [], codes: Map, errors: [] }
let measuring = false
function record(label, ms, code, err) {
  if (!measuring) return
  let s = stats.get(label)
  if (!s) stats.set(label, (s = { ms: [], codes: new Map(), errors: [] }))
  s.ms.push(ms)
  s.codes.set(code, (s.codes.get(code) ?? 0) + 1)
  if (err && s.errors.length < 5) s.errors.push(err)
}

async function http(label, url, init = {}, check) {
  const start = performance.now()
  let code = 0
  let body = ''
  let err = ''
  try {
    const res = await fetch(url.startsWith('http') ? url : BASE + url, {
      ...init,
      redirect: 'manual',
      signal: AbortSignal.timeout(60_000),
    })
    code = res.status
    body = await res.text()
    if (check && !check(res, body)) {
      err = `provera nije prošla (${code}): ${body.slice(0, 160).replace(/\s+/g, ' ')}`
      code = code === 200 ? 'PROVERA' : code
    }
  } catch (e) {
    code = 'GRESKA'
    err = e?.cause?.code || e?.message || String(e)
  }
  record(label, performance.now() - start, code, err)
  return { code, body }
}

// ---------- podaci (jednom, pre testa) ----------
console.log(`Staging: ${BASE}`)
const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text()
const productSlugs = [...sitemap.matchAll(/\/proizvodi\/([a-z0-9-]+)</g)].map((m) => m[1])
if (!productSlugs.length) throw new Error('Nema proizvoda u sitemap-u: da li server radi?')
const collections = ['sve', 'muske-carape', 'zenske-carape', 'sport-i-aktivne']

// varijante po proizvodu (samo dostupne), da porudžbine koriste prave ID-jeve
const variantPool = []
for (const slug of productSlugs.slice(0, 40)) {
  const r = await fetch(`${BASE}/api/varijante?slug=${slug}`)
  if (!r.ok) continue
  const j = await r.json()
  for (const v of j.variants ?? []) if (v.available) variantPool.push({ slug, id: v.id })
}
if (!variantPool.length) throw new Error('Nema dostupnih varijanti za porudžbine.')
console.log(`Proizvoda: ${productSlugs.length}, dostupnih varijanti za porudžbine: ${variantPool.length}`)

// server akcija placeOrder: ID iz build manifesta
const manifestPath = path.resolve('.next/server/server-reference-manifest.json')
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
const actionId = Object.entries(manifest.node ?? {}).find(
  ([, v]) => v.exportedName === 'placeOrder',
)?.[0]
if (!actionId) throw new Error('placeOrder nije pronađen u server-reference-manifest.json')
const { encodeReply } = await import('next/dist/compiled/react-server-dom-webpack/client.node.js').then(
  (m) => m.default ?? m,
)

const FIRST = ['Marko', 'Jelena', 'Nikola', 'Ana', 'Stefan', 'Milica', 'Luka', 'Tamara', 'Vuk', 'Ivana']
const LAST = ['Petrović', 'Jovanović', 'Nikolić', 'Marković', 'Đorđević', 'Stojanović', 'Ilić', 'Pavlović']
let orderSeq = 0

async function placeOrderAction(ip, lines) {
  const n = ++orderSeq
  const fd = new FormData()
  const fields = {
    email: `loadtest+${Date.now()}-${n}@example.com`,
    phone: `06${Math.floor(1000000 + Math.random() * 8999999)}`,
    name: `${pick(FIRST)} ${pick(LAST)}`,
    address1: `Ulica ${n} ${Math.floor(rnd(1, 99))}`,
    address2: '',
    postalCode: '11000',
    city: 'Beograd',
    note: 'LOADTEST',
    terms: 'on',
    paymentMethod: 'cod',
    discountCode: '',
    lines: JSON.stringify(lines),
  }
  for (const [k, v] of Object.entries(fields)) fd.append(k, v)
  const body = await encodeReply([{ status: 'idle', message: '' }, fd])
  return http(
    'porudzbina (server akcija)',
    '/porucivanje',
    {
      method: 'POST',
      headers: {
        accept: 'text/x-component',
        'next-action': actionId,
        'x-real-ip': ip,
      },
      body,
    },
    (res, text) => res.status === 200 && /"status":"success"/.test(text),
  )
}

// ---------- scenariji ----------
const ipOf = () => `10.${Math.floor(rnd(1, 250))}.${Math.floor(rnd(1, 250))}.${Math.floor(rnd(1, 250))}`
const page = (res, body) => res.status === 200 && body.length > 2000

async function visitor() {
  const ip = ipOf()
  const h = { headers: { 'x-real-ip': ip } }
  await http('početna', '/', h, page)
  await think()
  await http('kolekcija', `/kolekcije/${pick(collections)}`, h, page)
  const views = Math.floor(rnd(1, 4))
  for (let i = 0; i < views; i++) {
    await think()
    const slug = pick(productSlugs)
    await http('proizvod', `/proizvodi/${slug}`, h, page)
    if (Math.random() < 0.5) await http('api varijante', `/api/varijante?slug=${slug}`, h, (r) => r.status === 200)
  }
  if (Math.random() < 0.4) {
    await think()
    await http('pretraga', `/api/search?q=${pick(['carape', 'termo', 'sport', 'zenske', 'muske', 'srce'])}`, h, (r) => r.status === 200)
  }
  if (Math.random() < 0.3) {
    await think()
    const v = pick(variantPool)
    await http(
      'provera korpe',
      '/api/cart/validate',
      { ...h, method: 'POST', headers: { ...h.headers, 'content-type': 'application/json' }, body: JSON.stringify({ lines: [{ variantId: v.id, quantity: 1 }] }) },
      (r) => r.status === 200,
    )
  }
}

async function buyer() {
  const ip = ipOf()
  const h = { headers: { 'x-real-ip': ip } }
  const picks = Array.from({ length: Math.floor(rnd(1, 4)) }, () => pick(variantPool))
  await http('proizvod', `/proizvodi/${picks[0].slug}`, h, page)
  await sleep(rnd(500, 1500))
  const lines = picks.map((v) => ({ variantId: v.id, quantity: Math.random() < 0.8 ? 1 : 2 }))
  await http(
    'provera korpe',
    '/api/cart/validate',
    { ...h, method: 'POST', headers: { ...h.headers, 'content-type': 'application/json' }, body: JSON.stringify({ lines }) },
    (r) => r.status === 200,
  )
  await http('poručivanje (stranica)', '/porucivanje', h, page)
  await sleep(rnd(1000, 3000))
  await placeOrderAction(ip, lines)
}

// ---------- uzorkovanje servera ----------
const samples = []
let samplerTimer
if (PID) {
  let lastCpu = null
  samplerTimer = setInterval(() => {
    try {
      const out = execFileSync(
        'powershell',
        ['-NoProfile', '-Command', `$p=Get-Process -Id ${PID}; "$($p.CPU) $($p.WorkingSet64)"`],
        { encoding: 'utf8' },
      ).trim()
      const [cpu, ws] = out.split(' ').map(Number)
      if (lastCpu !== null) samples.push({ cpuPct: ((cpu - lastCpu) / 5) * 100, rssMb: ws / 1048576 })
      lastCpu = cpu
    } catch {}
  }, 5000)
}

// ---------- raspored dolazaka ----------
const inflight = new Set()
const spawn = (fn) => {
  const p = fn().catch((e) => record('NEOČEKIVANO', 0, 'GRESKA', String(e))).finally(() => inflight.delete(p))
  inflight.add(p)
}
function arrivals(perMinute, fn, stopAt) {
  return (async () => {
    const mean = 60_000 / perMinute
    while (Date.now() < stopAt) {
      spawn(fn)
      await sleep(-Math.log(1 - Math.random()) * mean) // Poissonovi dolasci
    }
  })()
}

console.log(`Test: ${VISITORS} posetilaca/min, ${ORDERS} porudžbina/min, ${DURATION}s (+${WARMUP}s zagrevanje)`)
const end = Date.now() + (WARMUP + DURATION) * 1000
setTimeout(() => (measuring = true), WARMUP * 1000)
const startMeasure = Date.now() + WARMUP * 1000
await Promise.all([arrivals(VISITORS, visitor, end), arrivals(ORDERS, buyer, end)])
const drain = Date.now()
while (inflight.size && Date.now() - drain < 120_000) await sleep(500)
clearInterval(samplerTimer)

// ---------- izveštaj ----------
const pct = (arr, p) => {
  const s = [...arr].sort((a, b) => a - b)
  return s.length ? s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))] : 0
}
const rows = []
let total = 0
let bad = 0
for (const [label, s] of [...stats].sort()) {
  const ok = [...s.codes].filter(([c]) => c === 200 || (typeof c === 'number' && c < 400)).reduce((a, [, n]) => a + n, 0)
  const n = s.ms.length
  total += n
  bad += n - ok
  rows.push({
    label,
    n,
    greske: n - ok,
    p50: Math.round(pct(s.ms, 50)),
    p95: Math.round(pct(s.ms, 95)),
    p99: Math.round(pct(s.ms, 99)),
    max: Math.round(Math.max(...s.ms)),
    kodovi: Object.fromEntries(s.codes),
    primeri: s.errors,
  })
}
const secs = (Date.now() - startMeasure) / 1000
console.log('\n=== REZULTAT ===')
console.table(rows.map(({ label, n, greske, p50, p95, p99, max }) => ({ zahtev: label, broj: n, greške: greske, 'p50 ms': p50, 'p95 ms': p95, 'p99 ms': p99, 'max ms': max })))
console.log(`Ukupno zahteva: ${total} (${(total / secs).toFixed(1)}/s), grešaka: ${bad} (${total ? ((bad / total) * 100).toFixed(2) : 0}%)`)
const order = stats.get('porudzbina (server akcija)')
console.log(`Porudžbine: poslato ${order?.ms.length ?? 0}, uspešno ${order ? (order.codes.get(200) ?? 0) - 0 : 0}, neuspešno ${order ? order.ms.length - (order.codes.get(200) ?? 0) : 0}`)
if (samples.length) {
  const cpu = samples.map((s) => s.cpuPct)
  const mem = samples.map((s) => s.rssMb)
  console.log(`Server (PID ${PID}): CPU prosek ${(cpu.reduce((a, b) => a + b, 0) / cpu.length).toFixed(0)}% (vrh ${Math.max(...cpu).toFixed(0)}%, 100% = jedno jezgro), memorija vrh ${Math.max(...mem).toFixed(0)} MB`)
}
for (const r of rows) if (r.primeri.length) console.log(`Greške [${r.label}]:`, r.primeri)

const outDir = path.resolve('.data/loadtest')
fs.mkdirSync(outDir, { recursive: true })
const file = path.join(outDir, `${LABEL}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
fs.writeFileSync(file, JSON.stringify({ args: { VISITORS, ORDERS, DURATION, WARMUP, THINK }, rows, samples, total, bad }, null, 2))
console.log('Izveštaj:', file)
