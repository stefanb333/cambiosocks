'use client'

import { useEffect, useRef } from 'react'
import {
  CONSENT_OPEN_EVENT,
  TRACKING_ENABLED,
  trackEcommerce,
  type AnalyticsItem,
} from '@/lib/analytics'

/** Kupovina: šalje se jednom po porudžbini, i kada se stranica potvrde ponovo otvori. */
export function TrackPurchase(props: {
  transactionId: string
  value: number
  shipping: number
  coupon: string | null
  items: AnalyticsItem[]
}) {
  const sent = useRef(false)
  useEffect(() => {
    const key = `cambio-purchase-${props.transactionId}`
    if (sent.current || localStorage.getItem(key)) return
    sent.current = true
    trackEcommerce('purchase', props.items, {
      transaction_id: props.transactionId,
      value: props.value,
      shipping: props.shipping,
      ...(props.coupon ? { coupon: props.coupon } : {}),
    })
    localStorage.setItem(key, '1')
  }, [props])
  return null
}

/** Link u footeru za promenu izbora o kolačićima. */
export function CookieSettings({ className }: { className?: string }) {
  if (!TRACKING_ENABLED) return null
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}
    >
      Podešavanja kolačića
    </button>
  )
}
