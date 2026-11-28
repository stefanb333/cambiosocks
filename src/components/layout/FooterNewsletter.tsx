'use client'

import { useActionState } from 'react'
import { subscribe, type NewsletterState } from '@/app/(frontend)/actions/newsletter'
import { HappyButton } from '@/components/home-happy/HappyButton'

const initial: NewsletterState = { status: 'idle', message: '' }

/** Figma "Email form" u footer-u (51:493): okvir #444, žuto dugme "Prijavi se" sa strelicom. */
export function FooterNewsletter({
  placeholder,
  buttonLabel,
}: {
  placeholder: string
  buttonLabel: string
}) {
  const [state, action, pending] = useActionState(subscribe, initial)

  return (
    <form action={action} className="relative" noValidate>
      <div className="flex items-center justify-between gap-2 overflow-hidden rounded-[4px] border-2 border-neutral-700 py-1 pr-1 pl-4 focus-within:border-neutral-400">
        <label htmlFor="footer-email" className="visually-hidden">
          E-mail adresa
        </label>
        <input
          id="footer-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          placeholder={placeholder}
          aria-invalid={state.status === 'error'}
          aria-describedby="footer-email-status"
          className="h-11 min-w-0 flex-1 bg-transparent font-display text-[16px] text-white outline-none placeholder:text-neutral-400 lg:h-auto lg:text-[15px]!"
        />
        <input
          type="text"
          name="company"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="hidden"
        />
        <HappyButton type="submit" disabled={pending} tone="yellow" className="shrink-0">
          {buttonLabel}
        </HappyButton>
      </div>
      <p
        id="footer-email-status"
        role="status"
        className={`absolute top-full left-0 mt-1.5 text-[13px] leading-4 ${state.status === 'error' ? 'text-[#ff8a80]' : 'text-yellow'}`}
      >
        {state.message}
      </p>
    </form>
  )
}
