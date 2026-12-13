import Link from 'next/link'
import { formatPrice } from '@/lib/money'
import type { ServerProps } from 'payload'

/**
 * Pregled prodavnice na početnoj strani admina: šta čeka obradu, brojke za poslednjih 30 dana,
 * prihod po danu, niska zaliha, poslednje porudžbine i prečice do svih delova admina.
 * Server komponenta: podaci se čitaju direktno iz baze. Ravan, miran izgled bez ikonica i senki.
 */

const TZ = 'Europe/Belgrade'
const DAY = 24 * 60 * 60 * 1000
const CHART_DAYS = 14
const ORDERS = '/admin/collections/orders'

const STATUS_LABELS: Record<string, string> = {
  nova: 'Nova',
  potvrdjena: 'Potvrđena',
  poslata: 'Poslata',
  isporucena: 'Isporučena',
  otkazana: 'Otkazana',
}

/** Ponoć u Beogradu za dati trenutak (server na Netlify-u radi u UTC-u). */
function startOfDay(date: Date): Date {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(date)
  const offset =
    new Intl.DateTimeFormat('en-US', { timeZone: TZ, timeZoneName: 'longOffset' })
      .formatToParts(date)
      .find((p) => p.type === 'timeZoneName')
      ?.value.replace('GMT', '') || '+00:00'
  return new Date(`${ymd}T00:00:00${offset}`)
}

function greeting(date: Date): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23' }).format(
      date,
    ),
  )
  if (hour < 11) return 'Dobro jutro'
  if (hour < 18) return 'Dobar dan'
  return 'Dobro veče'
}

const relative = new Intl.RelativeTimeFormat('sr-Latn', { numeric: 'auto' })
function timeAgo(iso: string, now: number): string {
  const minutes = Math.round((new Date(iso).getTime() - now) / 60000)
  if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relative.format(hours, 'hour')
  return relative.format(Math.round(hours / 24), 'day')
}

/** Promena u odnosu na prethodnih 30 dana, u procentima (null kada nema osnove za poređenje). */
function trend(current: number, previous: number): number | null {
  if (!previous) return null
  return Math.round(((current - previous) / previous) * 100)
}

export async function Dashboard({ payload, user }: ServerProps) {
  const now = new Date()
  const today = startOfDay(now)
  const from30 = new Date(today.getTime() - 29 * DAY)
  const from60 = new Date(today.getTime() - 59 * DAY)
  // Prag iz admina (Podešavanja prodavnice > Prag za nisku zalihu)
  const settings = await payload.findGlobal({ slug: 'shop-settings', depth: 0 })
  const lowStockLimit = settings.lowStockThreshold ?? 5

  const [orders, pending, recent, activeProducts, lowStock, pendingReviews, toShip] =
    await Promise.all([
      payload.find({
        collection: 'orders',
        where: { createdAt: { greater_than_equal: from60.toISOString() } },
        select: { total: true, status: true, createdAt: true },
        pagination: false,
        depth: 0,
      }),
      payload.count({ collection: 'orders', where: { status: { equals: 'nova' } } }),
      payload.find({
        collection: 'orders',
        sort: '-createdAt',
        limit: 6,
        depth: 0,
        select: {
          name: true,
          total: true,
          status: true,
          createdAt: true,
          email: true,
          shippingAddress: true,
        },
      }),
      payload.count({ collection: 'products', where: { status: { equals: 'active' } } }),
      payload.find({
        collection: 'variants',
        where: {
          and: [
            { trackInventory: { equals: true } },
            { stock: { less_than_equal: lowStockLimit } },
          ],
        },
        sort: 'stock',
        limit: 6,
        depth: 1,
        select: { title: true, stock: true, product: true },
        populate: { products: { title: true } },
      }),
      payload.count({ collection: 'reviews', where: { status: { equals: 'pending' } } }),
      payload.count({ collection: 'orders', where: { status: { equals: 'potvrdjena' } } }),
    ])

  // --- Popup i kodovi za popust (računa se iz prijava i porudžbina; otkazane se ne broje)
  const newsletter = { source: { equals: 'newsletter' as const } }
  // Popup jedini traži ime, pa se po njemu razlikuje od prijave u podnožju
  const viaPopup = { and: [newsletter, { firstName: { exists: true } }] }
  const [signups, popupSignups, popupRecent, popup, discounts, couponOrders] = await Promise.all([
    payload.count({ collection: 'subscribers', where: newsletter }),
    payload.count({ collection: 'subscribers', where: viaPopup }),
    payload.count({
      collection: 'subscribers',
      where: { and: [viaPopup, { createdAt: { greater_than_equal: from30.toISOString() } }] },
    }),
    payload.findGlobal({ slug: 'newsletter-popup', depth: 0 }),
    payload.find({ collection: 'discounts', pagination: false, depth: 0, sort: 'createdAt' }),
    payload.find({
      collection: 'orders',
      where: {
        and: [{ discountCode: { exists: true } }, { status: { not_equals: 'otkazana' } }],
      },
      select: { discountCode: true, discountTotal: true, total: true },
      pagination: false,
      depth: 0,
    }),
  ])
  const popupCode = popup.code?.trim().toUpperCase()
  const usage = new Map<string, { count: number; discount: number; revenue: number }>(
    discounts.docs.map((d) => [d.code, { count: 0, discount: 0, revenue: 0 }] as const),
  )
  for (const o of couponOrders.docs) {
    if (!o.discountCode) continue
    const row = usage.get(o.discountCode) ?? { count: 0, discount: 0, revenue: 0 }
    row.count += 1
    row.discount += o.discountTotal ?? 0
    row.revenue += o.total ?? 0
    usage.set(o.discountCode, row)
  }
  const popupUsed = popupCode ? (usage.get(popupCode)?.count ?? 0) : 0
  const popupStats = [
    {
      label: 'Prijave preko popupa',
      value: popupSignups.totalDocs,
      note: `${popupRecent.totalDocs} u poslednjih 30 dana`,
    },
    {
      label: 'Sve newsletter prijave',
      value: signups.totalDocs,
      note: 'Popup i podnožje zajedno',
    },
    {
      label: 'Iskorišćen popup kod',
      value: popupUsed,
      note: popupCode ? `Porudžbine sa kodom ${popupCode}` : 'Popup nema upisan kod',
    },
  ]

  // --- Brojke za 30 dana i poređenje sa prethodnih 30 (otkazane se ne računaju u prihod)
  const valid = orders.docs.filter((o) => o.status !== 'otkazana')
  const inRange = (o: (typeof valid)[number], start: Date, end: Date) => {
    const t = new Date(o.createdAt).getTime()
    return t >= start.getTime() && t < end.getTime()
  }
  const current = valid.filter((o) => inRange(o, from30, new Date(now.getTime() + 1)))
  const previous = valid.filter((o) => inRange(o, from60, from30))
  const sum = (list: typeof valid) => list.reduce((s, o) => s + (o.total ?? 0), 0)
  const revenue = sum(current)
  const average = current.length ? revenue / current.length : 0
  const todayCount = current.filter((o) => inRange(o, today, new Date(now.getTime() + 1))).length

  // --- Prihod po danu (poslednjih 14 dana)
  const days = Array.from({ length: CHART_DAYS }, (_, i) => {
    const start = new Date(today.getTime() - (CHART_DAYS - 1 - i) * DAY)
    const end = new Date(start.getTime() + DAY)
    return { start, total: sum(current.filter((o) => inRange(o, start, end))) }
  })
  const max = Math.max(...days.map((d) => d.total), 1)
  const dayLabel = new Intl.DateTimeFormat('sr-Latn', {
    timeZone: TZ,
    day: 'numeric',
    month: 'short',
  })

  const name = (user as { name?: string | null } | undefined)?.name?.trim().split(/\s+/)[0]
  const dateLine = new Intl.DateTimeFormat('sr-Latn', {
    timeZone: TZ,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(now)

  const stats = [
    { label: 'Prihod', value: formatPrice(revenue), change: trend(revenue, sum(previous)) },
    {
      label: 'Porudžbine',
      value: String(current.length),
      change: trend(current.length, previous.length),
    },
    {
      label: 'Prosečna korpa',
      value: formatPrice(average),
      change: trend(average, previous.length ? sum(previous) / previous.length : 0),
    },
    { label: 'Aktivni proizvodi', value: String(activeProducts.totalDocs), change: null },
  ]

  /** Šta čeka obradu: svako polje vodi pravo na filtriranu listu. */
  const tasks = [
    {
      label: 'Nove porudžbine',
      count: pending.totalDocs,
      href: `${ORDERS}?where[status][equals]=nova`,
      done: 'Nema novih',
    },
    {
      label: 'Za slanje',
      count: toShip.totalDocs,
      href: `${ORDERS}?where[status][equals]=potvrdjena`,
      done: 'Sve je poslato',
    },
    {
      label: 'Niska zaliha',
      count: lowStock.totalDocs,
      href: '/admin/collections/variants?sort=stock',
      done: 'Zaliha je uredna',
    },
    {
      label: 'Recenzije na čekanju',
      count: pendingReviews.totalDocs,
      href: '/admin/collections/reviews?where[status][equals]=pending',
      done: 'Nema na čekanju',
    },
  ]

  /** Svi delovi admina na jednom mestu, grupisani kao u bočnoj navigaciji. */
  const C = '/admin/collections'
  const G = '/admin/globals'
  const shortcuts = [
    {
      title: 'Prodavnica',
      links: [
        { label: 'Proizvodi', href: `${C}/products` },
        { label: 'Varijante i zalihe', href: `${C}/variants` },
        { label: 'Kolekcije', href: `${C}/shop-collections` },
      ],
    },
    {
      title: 'Prodaja',
      links: [
        { label: 'Porudžbine', href: ORDERS },
        { label: 'Kupci', href: `${C}/customers` },
        { label: 'Popusti', href: `${C}/discounts` },
        { label: 'Newsletter prijave', href: `${C}/subscribers` },
        { label: 'Recenzije', href: `${C}/reviews` },
      ],
    },
    {
      title: 'Sadržaj',
      links: [
        { label: 'Stranice', href: `${C}/pages` },
        { label: 'Blog', href: `${C}/posts` },
        { label: 'Mediji', href: `${C}/media` },
      ],
    },
    {
      title: 'Sajt',
      links: [
        { label: 'Početna stranica', href: `${G}/home-page` },
        { label: 'Zaglavlje (meni)', href: `${G}/header` },
        { label: 'Podnožje', href: `${G}/footer` },
        { label: 'Promo traka', href: `${G}/promo-bar` },
        { label: 'Podešavanja prodavnice', href: `${G}/shop-settings` },
      ],
    },
  ]

  return (
    <div className="cambio-dash">
      <header className="cambio-dash__head">
        <div>
          <p className="cambio-dash__eyebrow">{dateLine}</p>
          <h1 className="cambio-dash__title">
            {greeting(now)}
            {name ? `, ${name}` : ''}
          </h1>
          <p className="cambio-dash__lead">
            {todayCount
              ? `Danas ${todayCount === 1 ? 'je stigla 1 porudžbina' : `je stiglo ${todayCount} porudžbina`}.`
              : 'Danas još nema novih porudžbina.'}{' '}
            {pending.totalDocs
              ? `${pending.totalDocs} čeka potvrdu.`
              : 'Sve porudžbine su obrađene.'}
          </p>
        </div>
        <div className="cambio-dash__actions">
          <Link className="cambio-btn cambio-btn--primary" href={`${C}/products/create`}>
            Novi proizvod
          </Link>
          <a className="cambio-btn" href="/" target="_blank" rel="noreferrer">
            Otvori prodavnicu ↗
          </a>
        </div>
      </header>

      <section aria-labelledby="cambio-todo-title">
        <h2 id="cambio-todo-title" className="cambio-dash__label">
          Čeka obradu
        </h2>
        <div className="cambio-strip">
          {tasks.map((t) => (
            <Link
              key={t.label}
              href={t.href}
              className="cambio-strip__cell cambio-strip__cell--link"
            >
              <span className="cambio-strip__label">{t.label}</span>
              <span className={`cambio-strip__value ${t.count ? 'is-on' : 'is-off'}`}>
                {t.count || '0'}
              </span>
              <span className="cambio-strip__note">{t.count ? 'Otvori listu →' : t.done}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="cambio-stats-title">
        <h2 id="cambio-stats-title" className="cambio-dash__label">
          Poslednjih 30 dana
        </h2>
        <div className="cambio-strip">
          {stats.map((s) => (
            <div key={s.label} className="cambio-strip__cell">
              <span className="cambio-strip__label">{s.label}</span>
              <span className="cambio-strip__value">{s.value}</span>
              {s.change !== null ? (
                <span className={`cambio-strip__note ${s.change >= 0 ? 'is-up' : 'is-down'}`}>
                  {s.change >= 0 ? '+' : '−'}
                  {Math.abs(s.change)}% u odnosu na prethodnih 30 dana
                </span>
              ) : (
                <span className="cambio-strip__note">
                  {s.label === 'Aktivni proizvodi'
                    ? 'Vidljivo u prodavnici'
                    : 'Nema podataka za poređenje'}
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="cambio-popup-title">
        <h2 id="cambio-popup-title" className="cambio-dash__label">
          Popup i kodovi za popust
        </h2>
        <div className="cambio-strip">
          {popupStats.map((s) => (
            <Link
              key={s.label}
              href="/admin/collections/subscribers"
              className="cambio-strip__cell cambio-strip__cell--link"
            >
              <span className="cambio-strip__label">{s.label}</span>
              <span className="cambio-strip__value">{s.value}</span>
              <span className="cambio-strip__note">{s.note}</span>
            </Link>
          ))}
        </div>
      </section>

      {usage.size > 0 && (
        <section className="cambio-panel" aria-labelledby="cambio-codes-title">
          <div className="cambio-panel__head">
            <h2 id="cambio-codes-title">Korišćenje kodova</h2>
            <Link href="/admin/collections/discounts">Svi popusti →</Link>
          </div>
          <table className="cambio-orders__table">
            <thead>
              <tr>
                <th scope="col">Kod</th>
                <th scope="col" className="is-num">
                  Iskorišćen
                </th>
                <th scope="col" className="is-num">
                  Dat popust
                </th>
                <th scope="col" className="is-num">
                  Promet sa kodom
                </th>
              </tr>
            </thead>
            <tbody>
              {[...usage].map(([code, u]) => (
                <tr key={code}>
                  <td>
                    <Link
                      href={`${ORDERS}?where[discountCode][equals]=${encodeURIComponent(code)}`}
                    >
                      {code}
                    </Link>
                    {code === popupCode ? ' (popup)' : ''}
                  </td>
                  <td className="is-num">{u.count}×</td>
                  <td className="is-num">{formatPrice(u.discount)}</td>
                  <td className="is-num">{formatPrice(u.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <div className="cambio-dash__grid">
        <section className="cambio-panel cambio-chart" aria-labelledby="cambio-chart-title">
          <div className="cambio-panel__head">
            <h2 id="cambio-chart-title">Prihod po danu</h2>
            <span>poslednjih {CHART_DAYS} dana</span>
          </div>
          <ol className="cambio-chart__bars">
            {days.map((d, i) => (
              <li key={i} title={`${dayLabel.format(d.start)}: ${formatPrice(d.total)}`}>
                <span className="cambio-chart__track">
                  <span
                    className="cambio-chart__bar"
                    style={{ height: `${Math.max(2, (d.total / max) * 100)}%` }}
                    data-empty={d.total ? undefined : ''}
                  />
                </span>
                {/* Datum ispod svakog drugog stubića, uključujući danas */}
                <span className="cambio-chart__day">
                  {(CHART_DAYS - 1 - i) % 2 ? '' : dayLabel.format(d.start)}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="cambio-panel cambio-stock" aria-labelledby="cambio-stock-title">
          <div className="cambio-panel__head">
            <h2 id="cambio-stock-title">Niska zaliha</h2>
            <span>{lowStockLimit} kom ili manje</span>
          </div>
          {lowStock.docs.length ? (
            <ul className="cambio-stock__list">
              {lowStock.docs.map((v) => {
                const product = typeof v.product === 'object' && v.product ? v.product : null
                return (
                  <li key={v.id}>
                    <Link href={`/admin/collections/variants/${v.id}`}>
                      <span className="cambio-stock__name">
                        {product?.title ?? 'Proizvod'}
                        <small>{v.title}</small>
                      </span>
                      <span className={`cambio-stock__qty ${(v.stock ?? 0) <= 0 ? 'is-out' : ''}`}>
                        {(v.stock ?? 0) <= 0 ? 'Nema' : `${v.stock} kom`}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="cambio-empty">
              Sve varijante imaju više od {lowStockLimit} komada na stanju.
            </p>
          )}
        </section>
      </div>

      <section className="cambio-panel" aria-labelledby="cambio-orders-title">
        <div className="cambio-panel__head">
          <h2 id="cambio-orders-title">Poslednje porudžbine</h2>
          <Link href={ORDERS}>Sve porudžbine →</Link>
        </div>
        {recent.docs.length ? (
          <table className="cambio-orders__table">
            <thead>
              <tr>
                <th scope="col">Broj</th>
                <th scope="col">Kupac</th>
                <th scope="col">Status</th>
                <th scope="col" className="is-num">
                  Iznos
                </th>
                <th scope="col" className="is-num">
                  Vreme
                </th>
              </tr>
            </thead>
            <tbody>
              {recent.docs.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`${ORDERS}/${o.id}`}>{o.name ?? `#${o.id}`}</Link>
                  </td>
                  <td className="cambio-orders__customer">{o.shippingAddress?.name || o.email}</td>
                  <td>
                    <span className={`cambio-status cambio-status--${o.status}`}>
                      {STATUS_LABELS[o.status ?? ''] ?? o.status}
                    </span>
                  </td>
                  <td className="is-num">{formatPrice(o.total ?? 0)}</td>
                  <td className="is-num cambio-orders__time">
                    {timeAgo(o.createdAt, now.getTime())}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="cambio-empty">
            Još nema porudžbina. Kada kupac poruči, porudžbina se pojavljuje ovde.
          </p>
        )}
      </section>

      <section aria-labelledby="cambio-short-title">
        <h2 id="cambio-short-title" className="cambio-dash__label">
          Svi delovi admina
        </h2>
        <div className="cambio-short">
          {shortcuts.map((g) => (
            <nav key={g.title} className="cambio-short__group" aria-label={g.title}>
              <h3>{g.title}</h3>
              <ul>
                {g.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </section>
    </div>
  )
}
