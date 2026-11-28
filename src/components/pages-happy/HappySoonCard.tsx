'use client'

import { useActionState, useState } from 'react'
import { subscribe, type NewsletterState } from '@/app/(frontend)/actions/newsletter'
import { Sheet } from '@/components/ui/Sheet'

const initial: NewsletterState = { status: 'idle', message: '' }

/**
 * Varijanta kartice "Uskoro u prodaji" za blog u Happy Socks rasporedu (kartica kao promo blok na
 * originalu: slika 3:2, naslov i opis ispod). "Obavesti me" i panel sa prijavom rade isto kao u
 * SoonCard (ista server akcija, izvor "notify"); SoonCard ostaje nepromenjen.
 */
export function HappySoonCard({
  title,
  text,
  imageSrc,
}: {
  title: string
  text?: string | null
  imageSrc?: string | null
}) {
  const [open, setOpen] = useState(false)
  const [state, action, pending] = useActionState(subscribe, initial)

  return (
    <li className="hh-card">
      <div className="hh-media" style={{ aspectRatio: '3 / 2' }}>
        <img loading="lazy" src={imageSrc || '/figma/soon-placeholder.png'} alt="" />
      </div>
      <div className="hh-card__text">
        <h3 className="hh-card__title">{title}</h3>
        {text ? <p className="hh-card__desc">{text}</p> : null}
        <button
          type="button"
          className="hh-btn hh-btn--black hh-soon__btn"
          onClick={() => setOpen(true)}
        >
          <span className="hh-btn__icon" aria-hidden>
            <svg viewBox="0 0 10 10">
              <circle cx="5" cy="5" r="3.5" fill="currentColor" />
            </svg>
          </span>
          Obavesti me
        </button>
      </div>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        side="bottom-center"
        label={`Obavesti me: ${title}`}
        className="rounded-none!"
      >
        <div className="hh hh-soon">
          <div data-swipe-handle className="hh-soon__head">
            <div>
              <h2 className="hh-h5">{title}</h2>
              <p className="hh-soon__text">Ostavite e-mail i javićemo vam čim stigne u prodaju.</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Zatvori"
              className="hh-filter__close"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                <path d="M2 2l12 12M14 2 2 14" stroke="currentColor" strokeWidth="1.4" />
              </svg>
            </button>
          </div>
          {state.status === 'success' ? (
            <p className="hh-soon__ok" role="status">
              {state.message}
            </p>
          ) : (
            <form action={action} className="hh-soon__form" noValidate>
              <input type="hidden" name="source" value="notify" />
              <input type="hidden" name="interest" value={title} />
              <input
                type="text"
                name="company"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden
                className="hidden"
              />
              <label htmlFor={`hh-notify-${title}`} className="hh-news__label">
                E-mail
              </label>
              <input
                id={`hh-notify-${title}`}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                placeholder="ime@email.com"
                className="hh-soon__input"
              />
              {state.status === 'error' ? (
                <p className="hh-soon__err" role="alert">
                  {state.message}
                </p>
              ) : null}
              <button type="submit" disabled={pending} className="hh-filter__ok hh-soon__submit">
                Obavesti me
              </button>
            </form>
          )}
        </div>
      </Sheet>
    </li>
  )
}
