'use client'

import { useActionState } from 'react'
import { subscribe, type NewsletterState } from '@/app/(frontend)/actions/newsletter'

const initial: NewsletterState = { status: 'idle', message: '' }

/**
 * Varijanta newsletter forme za početnu (Happy Socks: natpis iznad, polje sa linijom ispod,
 * tekstualno dugme sa talasastom linijom). Šalje na istu server akciju kao NewsletterForm.
 */
export function HappyNewsletterForm({ placeholder }: { placeholder: string }) {
  const [state, action, pending] = useActionState(subscribe, initial)
  return (
    <form action={action} className="hh-news__form" noValidate>
      <label htmlFor="hh-newsletter-email" className="hh-news__label">
        E-mail
      </label>
      <div className="hh-news__row">
        <input
          id="hh-newsletter-email"
          className="hh-news__input"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder={placeholder}
          aria-invalid={state.status === 'error'}
          aria-describedby="hh-newsletter-status"
        />
        <input
          type="text"
          name="company"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="hidden"
        />
        <button type="submit" className="hh-news__submit" disabled={pending}>
          Prijavi se
        </button>
      </div>
      <p id="hh-newsletter-status" role="status" className="hh-news__status">
        {state.message}
      </p>
    </form>
  )
}
