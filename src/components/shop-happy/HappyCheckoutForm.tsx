'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { startTransition, useActionState, useEffect, useRef, useState } from 'react'
import {
  placeOrder,
  type CheckoutField,
  type CheckoutState,
} from '@/app/(frontend)/actions/checkout'
import { useCart } from '@/components/cart/CartProvider'
import { useCartPricing } from '@/components/cart/useCartPricing'
import { HappyButton } from '@/components/home-happy/HappyButton'
import { CheckoutSteps } from '@/components/pages-happy/CheckoutSteps'
import { formatPrice } from '@/lib/money'
import { CloseIcon, FreeShippingBar } from './HappyCart'

const initial: CheckoutState = { status: 'idle', message: '' }

/** Iste provere kao u CheckoutForm (server ostaje izvor istine). */
const validators: Partial<Record<CheckoutField, (v: string) => string | null>> = {
  email: (v) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? null : 'Unesite ispravnu e-mail adresu.',
  phone: (v) =>
    /^(\+3816\d{7,8}|06\d{7,8}|\+381[1-5]\d{6,8}|0[1-5]\d{6,8})$/.test(v.replace(/[\s\-/()]/g, ''))
      ? null
      : 'Unesite ispravan broj telefona, npr. 064 123 4567.',
  address1: (v) => (v.trim().length >= 3 ? null : 'Unesite ulicu i broj.'),
  postalCode: (v) => (/^\d{5}$/.test(v.trim()) ? null : 'Poštanski broj ima 5 cifara.'),
  city: (v) => (v.trim().length >= 2 ? null : 'Unesite grad.'),
}

/**
 * Poručivanje u rasporedu www.happysocks.com/gl/checkout/address: X, koraci, traka do besplatne
 * dostave, siva napomena, polja u mreži od 4 kolone (država, ime | prezime, adresa, 2. red adrese,
 * poštanski broj 1/4 | grad 3/4), kontakt (telefon, email), saglasnost, način dostave i plaćanja
 * sa linijama, pa siva traka pri dnu sa ukupnim iznosom i dugmetom.
 * Logika slanja (placeOrder, validacija, prazna korpa, preusmerenje) je ista kao u CheckoutForm;
 * ime i prezime se šalju zajedno kao polje "name".
 */
export function HappyCheckoutForm({
  deliveryEstimate,
  paymentLabel,
  paymentDescription,
  freeShippingThreshold,
  note,
}: {
  deliveryEstimate: string
  paymentLabel: string
  paymentDescription: string
  freeShippingThreshold: number | null
  note: string
}) {
  const router = useRouter()
  const cart = useCart()
  const { data } = useCartPricing(true)
  const [state, action, pending] = useActionState(placeOrder, initial)
  const [clientErrors, setClientErrors] = useState<Partial<Record<CheckoutField, string>>>({})
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const formRef = useRef<HTMLFormElement>(null)

  const errors = { ...clientErrors, ...(state.status === 'error' ? state.errors : {}) }

  useEffect(() => {
    if (state.status !== 'success' || !state.token) return
    cart.clear()
    cart.setDiscountCode('')
    if (state.redirectUrl) window.location.assign(state.redirectUrl)
    else router.replace(`/porucivanje/potvrda/${state.token}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  useEffect(() => {
    if (state.status !== 'error' || !state.errors) return
    // Prvo neispravno polje po redosledu na stranici (ne po redosledu grešaka sa servera).
    const el = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
    el?.focus()
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [state])

  const onBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const name = e.target.name as CheckoutField
    const check = validators[name]
    if (!check || !e.target.value) return
    setClientErrors((prev) => ({ ...prev, [name]: check(e.target.value) ?? undefined }))
  }
  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.name as CheckoutField
    if (clientErrors[name] && validators[name] && !validators[name]!(e.target.value)) {
      setClientErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }
  const checkName = () => {
    if (!first && !last) return
    const ok = first.trim().length >= 2 && last.trim().length >= 2
    setClientErrors((prev) => ({ ...prev, name: ok ? undefined : 'Unesite ime i prezime.' }))
  }

  if (cart.ready && !cart.lines.length && state.status !== 'success') {
    return (
      <div className="hh-co">
        <div className="hh-co__wrap">
          <CheckoutSteps current="podaci" />
          <div className="hh-co__empty">
            <h1 className="hh-h5">Korpa je prazna</h1>
            <p>Dodajte proizvode u korpu pre poručivanja.</p>
            <HappyButton href="/kolekcije/sve" tone="black">
              Pogledaj kolekciju
            </HappyButton>
          </div>
        </div>
      </div>
    )
  }

  const total = data?.total ?? 0
  const err = (name: CheckoutField) =>
    errors[name] ? (
      <p id={`${name}-greska`} className="hh-co__err">
        {errors[name]}
      </p>
    ) : null
  const aria = (name: CheckoutField) => ({
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${name}-greska` : undefined,
    onBlur,
    onChange,
  })
  const shipping = data ? (data.shipping === 0 ? 'Besplatno' : formatPrice(data.shipping)) : ''

  return (
    <form
      ref={formRef}
      className="hh-co"
      // onSubmit umesto action={...}: React posle action-a resetuje formu, a kupac
      // ne sme da izgubi unete podatke kada server vrati grešku.
      onSubmit={(e) => {
        e.preventDefault()
        const formData = new FormData(e.currentTarget)
        startTransition(() => action(formData))
      }}
      noValidate
    >
      <div className="hh-co__wrap">
        <div className="hh-co__close">
          <Link href="/korpa" aria-label="Nazad u korpu">
            <CloseIcon />
          </Link>
        </div>
        <CheckoutSteps current="podaci" />
        <h1 className="visually-hidden">Poručivanje</h1>

        <FreeShippingBar threshold={freeShippingThreshold} subtotal={data?.subtotal ?? 0} />

        <input type="hidden" name="lines" value={JSON.stringify(cart.lines)} />
        <input type="hidden" name="discountCode" value={cart.discountCode} />
        <input type="hidden" name="name" value={`${first.trim()} ${last.trim()}`.trim()} />
        <input
          type="text"
          name="company"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="hidden"
        />

        <div className="hh-co__form">
          {note ? <p className="hh-co__note">{note}</p> : null}

          <fieldset>
            <legend className="visually-hidden">Adresa za dostavu</legend>
            <div className="hh-co__grid">
              <div className="hh-co__f">
                <label htmlFor="co-drzava" className="hh-co__req">
                  Država
                </label>
                <select id="co-drzava" defaultValue="RS" aria-describedby="co-drzava-info">
                  <option value="RS">Srbija</option>
                </select>
                <p id="co-drzava-info" className="visually-hidden">
                  Dostava je moguća samo u Srbiji.
                </p>
              </div>
              <div className="hh-co__f hh-co__f--half">
                <label htmlFor="co-ime" className="hh-co__req">
                  Ime
                </label>
                <input
                  id="co-ime"
                  autoComplete="given-name"
                  value={first}
                  onChange={(e) => setFirst(e.target.value)}
                  onBlur={checkName}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'name-greska' : undefined}
                />
                {err('name')}
              </div>
              <div className="hh-co__f hh-co__f--half">
                <label htmlFor="co-prezime" className="hh-co__req">
                  Prezime
                </label>
                <input
                  id="co-prezime"
                  autoComplete="family-name"
                  value={last}
                  onChange={(e) => setLast(e.target.value)}
                  onBlur={checkName}
                  aria-invalid={Boolean(errors.name)}
                />
              </div>
              <div className="hh-co__f">
                <label htmlFor="co-adresa" className="hh-co__req">
                  Adresa (ne zaboravite kućni broj!)
                </label>
                <input
                  id="co-adresa"
                  name="address1"
                  autoComplete="address-line1"
                  placeholder="Ulica i kućni broj…"
                  {...aria('address1')}
                />
                {err('address1')}
              </div>
              <div className="hh-co__f">
                <label htmlFor="co-adresa2">Drugi red adrese (stan, sprat, ulaz, firma)</label>
                <input id="co-adresa2" name="address2" autoComplete="address-line2" />
              </div>
              <div className="hh-co__f hh-co__f--q">
                <label htmlFor="co-pb" className="hh-co__req">
                  Poštanski broj
                </label>
                <input
                  id="co-pb"
                  name="postalCode"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  maxLength={5}
                  {...aria('postalCode')}
                />
                {err('postalCode')}
              </div>
              <div className="hh-co__f hh-co__f--3q">
                <label htmlFor="co-grad" className="hh-co__req">
                  Grad
                </label>
                <input id="co-grad" name="city" autoComplete="address-level2" {...aria('city')} />
                {err('city')}
              </div>
            </div>
          </fieldset>

          <fieldset className="hh-co__fs">
            <legend className="hh-co__h3">Za potvrdu porudžbine i informacije o dostavi</legend>
            <div className="hh-co__grid">
              <div className="hh-co__f">
                <label htmlFor="co-telefon" className="hh-co__req">
                  Telefon
                </label>
                <input
                  id="co-telefon"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="064 123 4567"
                  {...aria('phone')}
                />
                <p className="hh-co__hint">Kurir vas zove pre isporuke.</p>
                {err('phone')}
              </div>
              <div className="hh-co__f">
                <label htmlFor="co-email" className="hh-co__req">
                  E-mail
                </label>
                <input
                  id="co-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  {...aria('email')}
                />
                {err('email')}
              </div>
              <div className="hh-co__f">
                <label htmlFor="co-napomena">Napomena za porudžbinu</label>
                <textarea
                  id="co-napomena"
                  name="note"
                  maxLength={500}
                  rows={3}
                  placeholder="Npr. pozovite pre dolaska"
                />
                {err('note')}
              </div>
            </div>
            <label className="hh-co__check">
              <input type="checkbox" name="terms" {...aria('terms')} />
              <span className="hh-co__req">
                Pročitao/la sam i prihvatam{' '}
                <Link href="/uslovi-koriscenja" target="_blank">
                  uslove kupovine
                </Link>{' '}
                i{' '}
                <Link href="/privatnost" target="_blank">
                  politiku privatnosti
                </Link>
              </span>
            </label>
            {err('terms')}
          </fieldset>

          <fieldset className="hh-co__methods">
            <legend className="visually-hidden">Način dostave</legend>
            <h3>Način dostave</h3>
            <label className="hh-co__method">
              <input type="radio" name="hh-delivery" value="courier" defaultChecked />
              <span className="hh-co__method-name">Kurirska služba</span>
              <span className="hh-co__method-price">{shipping}</span>
              <span className="hh-co__method-time">Rok isporuke: {deliveryEstimate}</span>
            </label>
          </fieldset>

          <fieldset className="hh-co__methods">
            <legend className="visually-hidden">Način plaćanja</legend>
            <h3>Način plaćanja</h3>
            <label className="hh-co__method">
              <input type="radio" name="paymentMethod" value="cod" defaultChecked />
              <span className="hh-co__method-name">{paymentLabel}</span>
              {paymentDescription ? (
                <span className="hh-co__method-time">{paymentDescription}</span>
              ) : null}
            </label>
          </fieldset>

          {state.status === 'error' && state.message ? (
            <div className="hh-co__alert" role="alert">
              {state.message} {state.cartChanged ? <Link href="/korpa">Pogledaj korpu</Link> : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="hh-co__foot edge-teeth">
        <div className="hh-co__foot-in">
          <p className="hh-co__foot-total">
            <span>Ukupno</span>
            <strong>{data ? formatPrice(total) : '…'}</strong>
          </p>
          <button type="submit" className="hh-co__cta" disabled={pending || !data?.lines.length}>
            {pending ? 'Šaljem porudžbinu…' : 'Poruči'}
          </button>
        </div>
      </div>
    </form>
  )
}
