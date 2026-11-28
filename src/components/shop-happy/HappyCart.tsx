'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useCart } from '@/components/cart/CartProvider'
import { useCartPricing } from '@/components/cart/useCartPricing'
import { HappyButton } from '@/components/home-happy/HappyButton'
import { CheckoutSteps } from '@/components/pages-happy/CheckoutSteps'
import { formatPrice } from '@/lib/money'

const rsd = formatPrice

/** X za zatvaranje (HS: 15px) */
export function CloseIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden>
      <path d="M1 1l13 13M14 1L1 14" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

export function CloseButton({ fallback = '/' }: { fallback?: string }) {
  const router = useRouter()
  return (
    <div className="hh-co__close">
      <button
        type="button"
        aria-label="Zatvori"
        onClick={() => {
          if (window.history.length > 1) router.back()
          else router.push(fallback)
        }}
      >
        <CloseIcon />
      </button>
    </div>
  )
}

/** Traka do besplatne dostave (HS: poruka 14px bold + traka 8px) */
export function FreeShippingBar({
  threshold,
  subtotal,
}: {
  threshold: number | null
  subtotal: number
}) {
  if (!threshold) return null
  const left = Math.max(0, threshold - subtotal)
  const pct = Math.min(100, Math.round((subtotal / threshold) * 100))
  return (
    <section className="hh-co__ship" aria-label="Besplatna dostava">
      <p>
        {left > 0 ? `Još ${rsd(left)} do besplatne dostave!` : 'Ostvarili ste besplatnu dostavu!'}
      </p>
      <div
        className="hh-co__bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="Napredak do besplatne dostave"
      >
        <span style={{ width: `${pct}%` }} />
      </div>
    </section>
  )
}

/**
 * Korpa u rasporedu www.happysocks.com/gl/checkout/cart: X, koraci, stavke (slika 80x88, naziv,
 * varijanta, jedinična cena, količina 120x28, kanta), siva napomena, kupon + zbir, traka do
 * besplatne dostave, "Dopuni porudžbinu" i siva traka pri dnu sa ukupnim iznosom i dugmetom.
 * Logika (useCart, useCartPricing, kupon) je ista kao u CartContents.
 */
export function HappyCart({
  freeShippingThreshold,
  note,
  upsell,
}: {
  freeShippingThreshold: number | null
  note: string
  upsell?: ReactNode
}) {
  const cart = useCart()
  const { data, loading, error, notices } = useCartPricing(true)
  const [code, setCode] = useState('')

  const lines = data?.lines ?? []
  const empty = cart.ready && cart.lines.length === 0
  const count = lines.reduce((n, l) => n + l.quantity, 0)

  return (
    <div className="hh-co">
      <div className="hh-co__wrap">
        <CloseButton fallback="/kolekcije/sve" />
        <CheckoutSteps current="korpa" />

        {empty ? (
          <div className="hh-co__empty">
            <h1 className="hh-h5">Korpa je prazna</h1>
            <p>Dodajte čarape koje vam se dopadaju i vratite se ovde.</p>
            <HappyButton href="/kolekcije/sve" tone="black">
              Pogledaj kolekciju
            </HappyButton>
          </div>
        ) : (
          <>
            <h1 className="visually-hidden">Korpa</h1>
            {notices.length ? (
              <ul className="hh-co__notices" role="status">
                {notices.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            ) : null}

            <ul className="hh-co__items" aria-busy={loading}>
              {lines.map((line) => (
                <li key={line.variantId} className="hh-co__item">
                  <Link
                    href={`/proizvodi/${line.slug}`}
                    className="hh-co__img"
                    tabIndex={-1}
                    aria-hidden
                  >
                    <span>
                      {line.image ? (
                        <Image
                          src={line.image.src}
                          alt=""
                          fill
                          sizes="80px"
                          className="object-contain"
                        />
                      ) : null}
                    </span>
                  </Link>
                  <div className="hh-co__details">
                    <div className="hh-co__top">
                      <div>
                        <Link href={`/proizvodi/${line.slug}`} className="hh-co__name">
                          {line.title}
                        </Link>
                        <p className="hh-co__variant">{line.variantLabel}</p>
                        <p className="hh-co__unit">
                          {line.compareAtPrice && line.compareAtPrice > line.unitPrice ? (
                            <s>{rsd(line.compareAtPrice)}</s>
                          ) : null}
                          {rsd(line.unitPrice)}
                        </p>
                      </div>
                      <p className="hh-co__price">{rsd(line.lineTotal)}</p>
                    </div>
                    <div className="hh-co__bottom">
                      <Qty
                        quantity={line.quantity}
                        max={line.maxQuantity}
                        onChange={(q) => cart.setQuantity(line.variantId, q)}
                        label={`${line.title}, ${line.variantLabel}`}
                      />
                      <button
                        type="button"
                        className="hh-co__remove"
                        onClick={() => cart.remove(line.variantId)}
                        aria-label={`Ukloni ${line.title} iz korpe`}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {loading && !lines.length ? (
              <p className="py-6 text-center text-[14px]">Učitavam korpu…</p>
            ) : null}
            {error ? (
              <p className="hh-co__error" role="alert">
                {error}
              </p>
            ) : null}

            {note ? <p className="hh-co__note">{note}</p> : null}

            {/* Zbir tek kad stigne serverski obračun (bez kratkog "0 RSD" pri učitavanju) */}
            {data ? (
              <div className="hh-co__summary">
                <form
                  className="hh-co__coupon"
                  onSubmit={(e) => {
                    e.preventDefault()
                    cart.setDiscountCode(code)
                  }}
                >
                  <div className="hh-co__coupon-row">
                    <label htmlFor="hh-kupon" className="visually-hidden">
                      Kupon za popust
                    </label>
                    <input
                      id="hh-kupon"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder={
                        cart.discountCode ? `Kupon: ${cart.discountCode}` : 'Kupon za popust'
                      }
                      autoCapitalize="characters"
                      autoComplete="off"
                      enterKeyHint="done"
                    />
                    <button type="submit">Primeni</button>
                  </div>
                  <span className="hh-co__info">
                    *Jedan kupon po porudžbini. Popust se vidi u zbiru odmah posle primene.
                  </span>
                  {data?.discountError ? (
                    <p className="hh-co__error" role="alert">
                      {data.discountError}{' '}
                      <button
                        type="button"
                        className="underline"
                        onClick={() => cart.setDiscountCode('')}
                      >
                        Ukloni kupon
                      </button>
                    </p>
                  ) : null}
                </form>

                <div className="hh-co__right">
                  <dl className="hh-co__rows">
                    <div className="hh-co__row">
                      <dt>
                        Proizvodi ({count} {count === 1 ? 'artikal' : 'artikla'})
                      </dt>
                      <dd>{rsd(data?.subtotal ?? 0)}</dd>
                    </div>
                    <div className="hh-co__row">
                      <dt>Dostava</dt>
                      <dd>{rsd(data?.shipping ?? 0)}</dd>
                    </div>
                    {data?.discount ? (
                      <div className="hh-co__row hh-co__row--discount">
                        <dt>
                          Popust ({data.discount.code}){' '}
                          <button type="button" onClick={() => cart.setDiscountCode('')}>
                            ukloni
                          </button>
                        </dt>
                        <dd>
                          {data.discount.freeShipping
                            ? 'Besplatna dostava'
                            : `- ${rsd(data.discount.amount)}`}
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                  <p className="hh-co__total">
                    <span>Ukupno&nbsp;&nbsp;</span>
                    <span>{rsd(data?.total ?? 0)}</span>
                  </p>
                </div>
              </div>
            ) : null}

            {data ? (
              <FreeShippingBar threshold={freeShippingThreshold} subtotal={data.subtotal} />
            ) : null}

            {upsell ? (
              <section className="hh-co__upsell" aria-labelledby="hh-dopuni">
                <h2 id="hh-dopuni">Dopuni porudžbinu</h2>
                <Upsell>{upsell}</Upsell>
              </section>
            ) : null}
          </>
        )}
      </div>

      {!empty ? (
        <div className="hh-co__foot edge-teeth">
          <div className="hh-co__foot-in">
            <p className="hh-co__foot-total">
              <span>Ukupno</span>
              <strong>{data ? rsd(data.total) : '…'}</strong>
            </p>
            <Link href="/porucivanje" className="hh-co__cta" aria-disabled={!lines.length}>
              Nastavi na poručivanje
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function Qty({
  quantity,
  max,
  onChange,
  label,
}: {
  quantity: number
  max: number | null
  onChange: (q: number) => void
  label: string
}) {
  const atMax = max !== null && quantity >= max
  return (
    <div className="hh-co__qty" role="group" aria-label={`Količina: ${label}`}>
      <button type="button" onClick={() => onChange(quantity - 1)} aria-label="Smanji količinu">
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
          <path d="M1 5h8" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>
      <span aria-live="polite">{quantity}</span>
      <button
        type="button"
        onClick={() => onChange(quantity + 1)}
        disabled={atMax}
        aria-label="Povećaj količinu"
      >
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
          <path d="M1 5h8M5 1v8" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </button>
    </div>
  )
}

function TrashIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path
        d="M3.5 5.5h13M8 5.5V3.5h4v2M5 5.5l.8 11h8.4l.8-11M8.5 8.5v5.5M11.5 8.5v5.5"
        stroke="currentColor"
        strokeWidth="1.4"
      />
    </svg>
  )
}

/**
 * Traka "Dopuni porudžbinu" sa strelicama kao na originalu: dva crna kruga 40px ispod liste,
 * razmak 64px, centrirano. Strelica pomera listu za širinu vidljivog dela; na krajevima je onemogućena.
 */
function Upsell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ start: true, end: false })

  useEffect(() => {
    const list = ref.current?.querySelector('ul')
    if (!list) return
    const update = () =>
      setEdge({
        start: list.scrollLeft <= 2,
        end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 2,
      })
    update()
    list.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      list.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const move = (dir: 1 | -1) => {
    const list = ref.current?.querySelector('ul')
    if (!list) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    list.scrollBy({ left: dir * list.clientWidth * 0.9, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <div ref={ref}>
      {children}
      {edge.start && edge.end ? null : (
        <div className="hh-co__arrows">
          <button
            type="button"
            onClick={() => move(-1)}
            disabled={edge.start}
            aria-label="Prethodni proizvodi"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
              <path d="M6.5 1.5 3 5l3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            disabled={edge.end}
            aria-label="Sledeći proizvodi"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
              <path d="M3.5 1.5 7 5 3.5 8.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}
