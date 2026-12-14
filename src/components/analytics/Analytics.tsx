'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  CONSENT_KEY,
  CONSENT_OPEN_EVENT,
  TRACKING_ENABLED,
  gtag,
  loadGtm,
  readConsent,
  track,
  type Consent,
} from '@/lib/analytics'
import { metaConsent, metaTrack } from '@/lib/metaPixel'
import './analytics.css'

const CHANGED = 'cambio:consent-changed'

const subscribe = (cb: () => void) => {
  window.addEventListener(CHANGED, cb)
  return () => window.removeEventListener(CHANGED, cb)
}
// Na serveru i tokom hidratacije izbor nije poznat, pa se traka ne crta
const useConsent = () =>
  useSyncExternalStore<Consent | 'unknown'>(subscribe, readConsent, () => 'unknown')

/** Posle odbijanja brišu se kolačići koje su Google Analytics i Meta Pixel već upisali. */
function dropTrackingCookies() {
  const domain = window.location.hostname.replace(/^www\./, '')
  for (const part of document.cookie.split(';')) {
    const name = part.split('=')[0].trim()
    if (!name.startsWith('_ga') && name !== '_fbp' && name !== '_fbc') continue
    for (const d of ['', `; domain=.${domain}`]) document.cookie = `${name}=; path=/; max-age=0${d}`
  }
}

/** Traka za saglasnost, učitavanje GTM-a i Meta Pixel-a i prikazi stranica (i pri kretanju bez osvežavanja). */
export function Analytics() {
  const consent = useConsent()
  const pathname = usePathname()
  const [reopened, setReopened] = useState(false)

  useEffect(() => {
    const open = () => setReopened(true)
    window.addEventListener(CONSENT_OPEN_EVENT, open)
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, open)
  }, [])

  // Prvi prikaz stranice Google tag šalje sam pri učitavanju; ovde se šalju samo sledeći
  // (kretanje kroz sajt bez osvežavanja).
  const seen = useRef<string | null>(null)
  useEffect(() => {
    if (consent !== 'granted') return
    loadGtm()
    const first = seen.current === null
    if (first || seen.current === pathname) {
      seen.current = pathname
      return
    }
    seen.current = pathname
    // Naslov nove stranice se upisuje posle promene adrese
    const t = setTimeout(() => track('page_view'), 50)
    return () => clearTimeout(t)
  }, [consent, pathname])

  // Meta Pixel ne šalje ništa sam, pa mu se prijavljuje svaki prikaz, i prvi
  const metaSeen = useRef<string | null>(null)
  useEffect(() => {
    if (consent !== 'granted' || metaSeen.current === pathname) return
    metaSeen.current = pathname
    metaTrack('PageView')
  }, [consent, pathname])

  const choose = (value: 'granted' | 'denied') => {
    try {
      localStorage.setItem(CONSENT_KEY, value)
    } catch {}
    if (document.getElementById('gtm-script'))
      gtag('consent', 'update', { analytics_storage: value })
    metaConsent(value === 'granted')
    if (value === 'denied') dropTrackingCookies()
    setReopened(false)
    window.dispatchEvent(new Event(CHANGED))
  }

  if (!TRACKING_ENABLED || consent === 'unknown' || (consent !== null && !reopened)) return null
  return (
    <div className="cmb-consent" role="region" aria-label="Kolačići">
      <p>
        Koristimo kolačiće za analitiku posete (Google Analytics) i merenje oglasa (Meta Pixel).{' '}
        <Link href="/privatnost">Politika privatnosti</Link>
      </p>
      <div className="cmb-consent__actions">
        <button type="button" onClick={() => choose('denied')}>
          Odbij
        </button>
        <button type="button" className="is-primary" onClick={() => choose('granted')}>
          Prihvatam
        </button>
      </div>
    </div>
  )
}
