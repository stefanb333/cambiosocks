'use client'

import { useActionState, useId, useState } from 'react'
import { submitReview, type ReviewState } from '@/app/(frontend)/actions/review'
import { HappyButton } from '@/components/home-happy/HappyButton'

const initial: ReviewState = { status: 'idle', message: '' }

/**
 * "Napiši recenziju": ocena 1-5 (zvezdice), ime, grad, tekst, e-mail (za oznaku potvrđene kupovine)
 * i saglasnost. Šalje se postojećoj akciji (Prodaja > Recenzije, status "Na čekanju") na proveru pre objave.
 */
export function ReviewForm({ productId }: { productId: number }) {
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [state, action, pending] = useActionState(submitReview, initial)
  const id = useId()

  if (state.status === 'success') {
    return (
      <p className="hh-rv-form__ok" role="status">
        {state.message || 'Hvala! Recenzija je poslata i biće objavljena posle provere.'}
      </p>
    )
  }

  if (!open) {
    return (
      <div className="hh-rv-form__open">
        <HappyButton type="button" tone="black" onClick={() => setOpen(true)}>
          Napiši recenziju
        </HappyButton>
      </div>
    )
  }

  const shown = hover || rating
  return (
    <form action={action} className="hh-rv-form" noValidate>
      <h3 className="hh-rv-form__title">Vaša recenzija</h3>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="rating" value={rating || ''} />
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="hidden"
      />

      <fieldset className="hh-rv-form__field">
        <legend className="hh-rv-form__label">Ocena</legend>
        <div
          className="hh-rv-form__stars"
          role="radiogroup"
          aria-label="Ocena od 1 do 5"
          onMouseLeave={() => setHover(0)}
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} od 5`}
              className={n <= shown ? 'is-on' : ''}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
            >
              ★
            </button>
          ))}
        </div>
        {state.errors?.rating ? <p className="hh-rv-form__err">{state.errors.rating}</p> : null}
      </fieldset>

      <div className="hh-rv-form__field">
        <label htmlFor={`${id}-name`} className="hh-rv-form__label">
          Ime
        </label>
        <input
          id={`${id}-name`}
          name="name"
          autoComplete="given-name"
          maxLength={60}
          aria-invalid={Boolean(state.errors?.name)}
        />
        {state.errors?.name ? <p className="hh-rv-form__err">{state.errors.name}</p> : null}
      </div>

      <div className="hh-rv-form__field">
        <label htmlFor={`${id}-city`} className="hh-rv-form__label">
          Grad (opciono)
        </label>
        <input id={`${id}-city`} name="city" autoComplete="address-level2" maxLength={60} />
        {state.errors?.city ? <p className="hh-rv-form__err">{state.errors.city}</p> : null}
      </div>

      <div className="hh-rv-form__field">
        <label htmlFor={`${id}-text`} className="hh-rv-form__label">
          Recenzija
        </label>
        <textarea
          id={`${id}-text`}
          name="text"
          rows={4}
          minLength={10}
          maxLength={1500}
          aria-invalid={Boolean(state.errors?.text)}
        />
        {state.errors?.text ? <p className="hh-rv-form__err">{state.errors.text}</p> : null}
      </div>

      <div className="hh-rv-form__field">
        <label htmlFor={`${id}-email`} className="hh-rv-form__label">
          E-mail (opciono, ne objavljuje se)
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          aria-invalid={Boolean(state.errors?.email)}
        />
        <p className="hh-rv-form__note">
          Ako ste kupili ovaj par, recenzija dobija oznaku „Potvrđena kupovina”.
        </p>
        {state.errors?.email ? <p className="hh-rv-form__err">{state.errors.email}</p> : null}
      </div>

      <label className="hh-rv-form__consent">
        <input type="checkbox" name="consent" aria-invalid={Boolean(state.errors?.consent)} />
        <span>Saglasan/saglasna sam da se recenzija objavi sa mojim imenom i gradom.</span>
      </label>
      {state.errors?.consent ? <p className="hh-rv-form__err">{state.errors.consent}</p> : null}

      {state.status === 'error' && state.message ? (
        <p className="hh-rv-form__err" role="alert">
          {state.message}
        </p>
      ) : null}
      <p className="hh-rv-form__note">Recenzija se objavljuje posle provere.</p>
      <HappyButton type="submit" tone="black" disabled={pending}>
        {pending ? 'Šaljem…' : 'Pošalji recenziju'}
      </HappyButton>
    </form>
  )
}
