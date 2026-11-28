'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, type ReactNode } from 'react'

/**
 * Korpa kao sloj preko trenutne stranice, kao na originalu (/gl/checkout/cart otvoren klikom):
 * fiksni sloj preko celog ekrana ispod navigacije, bez animacije, stranica iza se ne skroluje,
 * Escape ili X vraćaju na prethodnu stranicu na isto mesto. Direktno otvaranje /korpa ostaje obična stranica.
 */
export function CartLayer({ children }: { children: ReactNode }) {
  const router = useRouter()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const html = document.documentElement
    const prev = html.style.overflow
    html.style.overflow = 'hidden'
    const opener = document.activeElement as HTMLElement | null
    ref.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') router.back()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      html.style.overflow = prev
      document.removeEventListener('keydown', onKey)
      opener?.focus?.({ preventScroll: true })
    }
  }, [router])

  return (
    <div
      ref={ref}
      className="hh-co-layer"
      role="dialog"
      aria-modal="true"
      aria-label="Korpa"
      tabIndex={-1}
    >
      {children}
    </div>
  )
}
