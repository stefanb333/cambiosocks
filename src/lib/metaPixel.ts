/**
 * Meta Pixel. Radi samo kada je podešen NEXT_PUBLIC_META_PIXEL_ID i kada je posetilac prihvatio
 * kolačiće (proverava pozivalac); do tada se Meti ne šalje ništa.
 */
const ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || ''
export const META_PIXEL_ID = /^\d{10,20}$/.test(ID) ? ID : ''

type Fbq = {
  (...args: unknown[]): void
  callMethod?: (...args: unknown[]) => void
  queue: unknown[]
  push: Fbq
  loaded: boolean
  version: string
  disablePushState?: boolean
}

declare global {
  interface Window {
    fbq?: Fbq
    _fbq?: Fbq
  }
}

/**
 * Adresa potvrde porudžbine sadrži tajni token (D-010). Meta uz svaki događaj šalje adresu
 * stranice i ne može joj se podmetnuti druga, pa se na toj stranici ne šalje ništa.
 */
const isPrivatePage = () => window.location.pathname.startsWith('/porucivanje/potvrda/')

/** Učitava pixel jednom. */
function load() {
  if (window.fbq) return
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args)
    else fbq.queue.push(args)
  } as Fbq
  fbq.queue = []
  fbq.push = fbq
  fbq.loaded = true
  fbq.version = '2.0'
  // Prikaze stranica šaljemo sami, da pixel ne bi sam prijavio i adresu sa tokenom
  fbq.disablePushState = true
  window.fbq = window._fbq = fbq
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://connect.facebook.net/en_US/fbevents.js'
  document.head.appendChild(script)
  // Bez automatskog prikupljanja klikova i podataka sa stranice
  fbq('set', 'autoConfig', false, META_PIXEL_ID)
  fbq('init', META_PIXEL_ID)
}

export function metaTrack(event: string, data?: Record<string, unknown>) {
  if (!META_PIXEL_ID || typeof window === 'undefined' || isPrivatePage()) return
  load()
  window.fbq!('track', event, data)
}

/** Kada posetilac promeni izbor, a pixel je već učitan. */
export function metaConsent(granted: boolean) {
  window.fbq?.('consent', granted ? 'grant' : 'revoke')
}
