'use client'

import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'
import { useCart } from '@/components/cart/CartProvider'
import type { PdpOption, PdpVariant } from '@/lib/catalog/product'

type Data = { options: PdpOption[]; variants: Pick<PdpVariant, 'id' | 'values' | 'available'>[] }

/**
 * Dugme korpe na kartici proizvoda, kao "quick shop" na originalu: otvara izbor veličine (i boje)
 * preko dna kartice i dodaje u korpu bez odlaska na stranicu proizvoda. Kada postoji samo jedna
 * varijanta, dodaje je odmah.
 */
export function QuickAdd({ slug, title }: { slug: string; title: string }) {
  const cart = useCart()
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<Data | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [status, setStatus] = useState('')
  const [added, setAdded] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panelId = useId()

  const close = () => {
    setOpen(false)
    setStatus('')
    buttonRef.current?.focus()
  }

  useEffect(() => {
    if (!open) return
    panelRef.current?.focus()
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (!panelRef.current?.contains(t) && !buttonRef.current?.contains(t)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  useEffect(() => {
    if (!added) return
    const t = setTimeout(() => setAdded(false), 1800)
    return () => clearTimeout(t)
  }, [added])

  const add = (variantId: number) => {
    cart.add(variantId, 1)
    setOpen(false)
    setStatus('')
    setAdded(true)
    buttonRef.current?.focus()
  }

  const onButton = async () => {
    if (open) return close()
    setStatus('')
    let next = data
    if (!next) {
      setOpen(true)
      try {
        const res = await fetch(`/api/varijante?slug=${encodeURIComponent(slug)}`)
        if (!res.ok) throw new Error()
        next = (await res.json()) as Data
      } catch {
        setStatus('Greška pri učitavanju. Pokušajte ponovo.')
        return
      }
      setData(next)
      // Opcija sa jednom vrednošću se bira sama
      setPicked(next.options.map((o) => (o.values.length === 1 ? o.values[0].value : '')))
    }
    if (next.variants.length === 1 && next.variants[0].available) return add(next.variants[0].id)
    setOpen(true)
  }

  const isAvailable = (index: number, value: string) =>
    Boolean(
      data?.variants.some(
        (v) =>
          v.available &&
          v.values[index] === value &&
          v.values.every((val, i) => i === index || !picked[i] || val === picked[i]),
      ),
    )

  const submit = () => {
    if (!data) return
    const missing = data.options.find((_, i) => !picked[i])
    if (missing) return setStatus(`Izaberite: ${missing.name.toLowerCase()}.`)
    const variant = data.variants.find((v) => v.values.every((val, i) => val === picked[i]))
    if (!variant?.available) return setStatus('Ova varijanta trenutno nije na stanju.')
    add(variant.id)
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={`hh-cart ${open || added ? 'is-active' : ''}`}
        aria-label={`Dodaj u korpu: ${title}`}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={onButton}
      >
        {added ? (
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden>
            <path d="m4 12.5 5 5L20 6.5" stroke="currentColor" strokeWidth="2.2" />
          </svg>
        ) : (
          <img src="/figma/nav-cart-dark.svg" alt="" width={18} height={18} loading="lazy" />
        )}
      </button>
      <span className="visually-hidden" role="status">
        {added ? 'Dodato u korpu.' : ''}
      </span>
      {open ? (
        <div
          ref={panelRef}
          id={panelId}
          className="hh-quick"
          role="dialog"
          aria-label={`Izbor za korpu: ${title}`}
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === 'Escape') close()
          }}
        >
          <button type="button" className="hh-quick__close" aria-label="Zatvori" onClick={close}>
            <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden>
              <path d="M1 1l8 8M9 1 1 9" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
          {data ? (
            <>
              {data.options.map((o, i) =>
                o.values.length > 1 ? (
                  <fieldset key={o.name} className="hh-quick__group">
                    <legend>{o.name}</legend>
                    <div className="hh-quick__values">
                      {o.values.map((v) => (
                        <button
                          key={v.value}
                          type="button"
                          className="hh-quick__value"
                          aria-pressed={picked[i] === v.value}
                          disabled={!isAvailable(i, v.value)}
                          onClick={() => {
                            setStatus('')
                            setPicked((p) => p.map((x, j) => (j === i ? v.value : x)))
                          }}
                        >
                          {v.value}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                ) : null,
              )}
              <button type="button" className="hh-quick__add" onClick={submit}>
                Dodaj u korpu
              </button>
              <Link href={`/proizvodi/${slug}`} className="hh-quick__more">
                Detalji proizvoda
              </Link>
            </>
          ) : status ? null : (
            <p className="hh-quick__status">Učitavanje…</p>
          )}
          {status ? (
            <p className="hh-quick__status" role="alert">
              {status}
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
