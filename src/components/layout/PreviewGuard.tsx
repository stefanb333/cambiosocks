'use client'

import { useEffect, useState } from 'react'

/**
 * Samo u statičnom pregledu (NEXT_PUBLIC_STATIC_PREVIEW=1): nema servera, pa se slanje formi
 * (porudžbina, newsletter, kontakt, "Obavesti me") zaustavlja pre React-a i prikazuje se kratka poruka.
 * Pretraga (role="search") i kupon u korpi rade normalno.
 */
export function PreviewGuard() {
  const [msg, setMsg] = useState<string | null>(null)

  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement
      if (form.matches('[role="search"], .hh-co__coupon')) return
      e.preventDefault()
      e.stopImmediatePropagation()
      setMsg('Ovo je pregled sajta: slanje formi (porudžbina, newsletter, kontakt) je isključeno.')
      clearTimeout(t)
      t = setTimeout(() => setMsg(null), 4500)
    }
    window.addEventListener('submit', onSubmit, true)
    return () => {
      window.removeEventListener('submit', onSubmit, true)
      clearTimeout(t)
    }
  }, [])

  return (
    <div role="status" aria-live="polite" className={`hs-preview-toast ${msg ? 'is-on' : ''}`}>
      {msg}
    </div>
  )
}
