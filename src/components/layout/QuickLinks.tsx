'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useId, useState } from 'react'
import type { QuickLink } from '@/components/home-happy/data'

const HIDDEN_ON = ['/korpa', '/porucivanje']

/**
 * Plutajući brzi linkovi dole desno, kao na originalu (www.happysocks.com/gl/):
 * - okruglo sivo dugme 48px (senka 0 4px 8px / 0 0 1px) otvara i zatvara pilule; meni je zatvoren
 *   dok kupac ne klikne na dugme (bez automatskog otvaranja);
 * - pilule: bele, visine 48px, radijus 48px, padding 6/6/6/16, tekst 14.4px/500, sličica 36px u krugu
 *   desno; razmak 8px; iznad njih belo dugme X 28px (0.3s ulazak);
 * - na telefonu su u jednom vodoravnom redu pri dnu (X levo, pilule se prevlače, dugme desno).
 * X ih zatvara. Ne prikazuje se na korpi i poručivanju.
 */
export function QuickLinks({ links }: { links: QuickLink[] }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const listId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  if (!links.length || HIDDEN_ON.some((p) => pathname.startsWith(p))) return null

  const dismiss = () => setOpen(false)

  return (
    <div className={`hs-ql ${open ? 'is-open' : ''}`}>
      {open ? (
        <div className="hs-ql__panel">
          <button
            type="button"
            className="hs-ql__close"
            onClick={dismiss}
            aria-label="Zatvori brze linkove"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
              <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </button>
          <ul id={listId} className="hs-ql__list" aria-label="Brzi linkovi">
            {links.map((l, i) => (
              <li key={l.href} style={{ animationDelay: `${i * 40}ms` }}>
                <Link href={l.href} className="hs-ql__pill" onClick={() => setOpen(false)}>
                  <span className="hs-ql__label">{l.label}</span>
                  <span className="hs-ql__thumb">
                    {l.thumb ? (
                      <img src={l.thumb} alt="" width={36} height={36} decoding="async" />
                    ) : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <button
        type="button"
        className="hs-ql__fab"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={open ? 'Sakrij brze linkove' : 'Prikaži brze linkove'}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
          <path
            d="M5 7.5h14M5 12h14M5 16.5h9"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </button>
    </div>
  )
}
