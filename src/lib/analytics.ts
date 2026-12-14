import { META_PIXEL_ID, metaTrack } from './metaPixel'

/**
 * Analitika preko Google Tag Manager-a. Radi samo kada je podešen NEXT_PUBLIC_GTM_ID i kada je
 * posetilac prihvatio kolačiće; do tada se Google-u ne šalje ništa.
 */
const ID = process.env.NEXT_PUBLIC_GTM_ID || ''
export const GTM_ID = /^GTM-[A-Z0-9]+$/.test(ID) ? ID : ''

// "v2": ranija saglasnost je data samo za Google analitiku, pa se zbog Meta Pixel-a pita ponovo
export const CONSENT_KEY = 'cambio-consent-v2'
export const CONSENT_OPEN_EVENT = 'cambio:consent-open'

export type Consent = 'granted' | 'denied' | null

export type AnalyticsItem = {
  item_id: string
  item_name: string
  item_variant?: string
  price: number
  quantity?: number
}

declare global {
  interface Window {
    dataLayer?: unknown[]
  }
}

export function readConsent(): Consent {
  try {
    const value = localStorage.getItem(CONSENT_KEY)
    return value === 'granted' || value === 'denied' ? value : null
  } catch {
    return null
  }
}

/** Adresa potvrde porudžbine sadrži tajni token (D-010) i on ne sme da ode u analitiku. */
export const cleanUrl = (url: string) => url.replace(/(\/porucivanje\/potvrda)\/[^/?#]+/, '$1')

export function gtag(..._args: unknown[]) {
  // gtag očekuje baš "arguments" objekat, ne niz
  // eslint-disable-next-line prefer-rest-params
  ;(window.dataLayer ??= []).push(arguments)
}

export const TRACKING_ENABLED = Boolean(GTM_ID || META_PIXEL_ID)

/** Učitava GTM jednom; poziva se samo posle saglasnosti, pre prvog događaja. */
export function loadGtm() {
  if (!GTM_ID || document.getElementById('gtm-script')) return
  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  })
  gtag('set', pageFields())
  window.dataLayer!.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  const script = document.createElement('script')
  script.id = 'gtm-script'
  script.async = true
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`
  document.head.appendChild(script)
}

const pageFields = () => ({
  page_location: cleanUrl(window.location.href),
  page_referrer: cleanUrl(document.referrer),
})

export function track(event: string, data: Record<string, unknown> = {}) {
  if (!GTM_ID || typeof window === 'undefined' || readConsent() !== 'granted') return
  loadGtm()
  // Važi i za događaje koje Google Analytics šalje sam (angažovanje, skrol)
  gtag('set', pageFields())
  // Prethodni ecommerce podaci se brišu da se ne bi preneli u sledeći događaj
  window.dataLayer!.push({ ecommerce: null })
  window.dataLayer!.push({ event, ...pageFields(), page_title: document.title, ...data })
}

export function trackEcommerce(
  event: 'view_item' | 'add_to_cart' | 'begin_checkout' | 'purchase',
  items: AnalyticsItem[],
  extra: Record<string, unknown> = {},
) {
  const value = items.reduce((sum, i) => sum + i.price * (i.quantity ?? 1), 0)
  track(event, { ecommerce: { currency: 'RSD', value, ...extra, items } })
  // Kupovinu Meti šalje forma za poručivanje (vidi trackMetaPurchase)
  if (event !== 'purchase' && readConsent() === 'granted')
    metaTrack(META_EVENTS[event], metaData(items, value))
}

const META_EVENTS = {
  view_item: 'ViewContent',
  add_to_cart: 'AddToCart',
  begin_checkout: 'InitiateCheckout',
} as const

const metaData = (items: AnalyticsItem[], value: number) => ({
  currency: 'RSD',
  value,
  content_type: 'product',
  content_ids: items.map((i) => i.item_id),
  num_items: items.reduce((sum, i) => sum + (i.quantity ?? 1), 0),
})

/**
 * Meta "Purchase". Poziva se sa stranice za poručivanje čim porudžbina uspe, pre prelaska na
 * potvrdu čija adresa sadrži tajni token i ne sme da ode Meti.
 */
export function trackMetaPurchase(items: AnalyticsItem[], value: number) {
  if (readConsent() === 'granted') metaTrack('Purchase', metaData(items, value))
}
