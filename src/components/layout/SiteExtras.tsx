'use client'

import Link from 'next/link'
import { createContext, useActionState, useContext, useId } from 'react'
import { subscribe, type NewsletterState } from '@/app/(frontend)/actions/newsletter'

export type SocialLink = { label: string; href: string; icon: 'facebook' | 'instagram' | 'tiktok' }

const initial: NewsletterState = { status: 'idle', message: '' }

/** Tekstovi newslettera u meniju iz CMS-a (Zaglavlje); postavlja ih HeaderClient. */
export const ExtrasTextContext = createContext<{ text?: string | null; note?: string | null }>({})

/**
 * Dno menija kao na originalu (www.happysocks.com/gl/, mobilni meni):
 * - siva ploča (#d9d9d9, padding 20/16, razmak 24): "Destinacija dostave" sa zastavom 18x12 i nazivom zemlje
 *   (Cambio šalje samo u Srbiju, pa nema dugmeta za promenu) i "Pratite Cambio" sa ikonama 24px (polje 48px);
 * - newsletter (Cambio plava umesto roze) sa talasastom gornjom ivicom: naslov 12px, tekst 14/24,
 *   polje sa linijom i dugme "Prijavi se", napomena 12px sa linkom na politiku privatnosti.
 * Od 600px su delovi u dve kolone. Koristi se u mobilnom meniju i na desktopu iznad podnožja.
 */
export function SiteExtras({
  socials,
  variant,
}: {
  socials: SocialLink[]
  variant: 'menu' | 'page'
}) {
  const [state, action, pending] = useActionState(subscribe, initial)
  const id = useId()
  const copy = useContext(ExtrasTextContext)

  return (
    <div className={`hs-extras hs-extras--${variant}`}>
      <div className="hs-extras__gray">
        <div className="hs-extras__in">
          <div className="hs-extras__item">
            <p className="hs-extras__caption">Destinacija dostave</p>
            <p className="hs-extras__country">
              <SerbiaFlag />
              <span>Srbija</span>
            </p>
          </div>
          {socials.length ? (
            <div className="hs-extras__item">
              <p className="hs-extras__caption">Pratite Cambio</p>
              <ul className="hs-extras__socials">
                {socials.map((s) => (
                  <li key={s.icon}>
                    <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}>
                      <SocialIcon name={s.icon} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      <section className="hs-extras__news" aria-labelledby={`${id}-nl`}>
        <div className="hs-extras__edge" aria-hidden />
        <div className="hs-extras__in">
          <div className="hs-extras__item">
            <h2 id={`${id}-nl`} className="hs-extras__caption">
              Newsletter
            </h2>
            <p className="hs-extras__text">
              {copy.text ||
                'Prijavi se na Cambio novosti i uzmi 10% popusta* na prvu porudžbinu. Nove kolekcije i akcije stižu prvo kod tebe.'}
            </p>
          </div>
          <div className="hs-extras__item">
            <form action={action} className="hs-extras__form" noValidate>
              <label htmlFor={`${id}-email`} className="hs-extras__label">
                E-mail
              </label>
              <div className="hs-extras__row">
                <input
                  id={`${id}-email`}
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                  placeholder="Tvoja e-mail adresa"
                  aria-invalid={state.status === 'error'}
                  aria-describedby={`${id}-status`}
                />
                <input
                  type="text"
                  name="company"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden
                  className="hidden"
                />
                <button type="submit" disabled={pending}>
                  Prijavi se
                </button>
              </div>
              <p id={`${id}-status`} role="status" className="hs-extras__status">
                {state.message}
              </p>
            </form>
            <p className="hs-extras__legal">
              {copy.note || '*Popust se ne sabira sa drugim akcijama.'} Prijavom prihvataš našu{' '}
              <Link href="/privatnost">politiku privatnosti</Link>.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

/** Zastava Srbije (državna trobojka) 18x12 */
function SerbiaFlag() {
  return (
    <svg width="18" height="12" viewBox="0 0 18 12" aria-hidden className="hs-extras__flag">
      <rect width="18" height="4" fill="#c6363c" />
      <rect y="4" width="18" height="4" fill="#0c4076" />
      <rect y="8" width="18" height="4" fill="#ffffff" />
    </svg>
  )
}

export function SocialIcon({ name }: { name: SocialLink['icon'] }) {
  if (name === 'facebook') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
        <path d="M3 3h18v18h-5.6v-6.9h2.3l.4-2.7h-2.7V9.7c0-.8.3-1.3 1.4-1.3h1.4V6c-.3 0-1.1-.1-2.1-.1-2.1 0-3.5 1.3-3.5 3.6v1.9H10.3v2.7h2.3V21H3V3Z" />
      </svg>
    )
  }
  if (name === 'instagram') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
        <rect x="2.5" y="2.5" width="19" height="19" rx="5" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="2" />
        <circle cx="17.6" cy="6.4" r="1.3" fill="currentColor" />
      </svg>
    )
  }
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M16.6 2h-3.3v13.4a3 3 0 1 1-3-3c.3 0 .6 0 .9.1V9.1a6.4 6.4 0 1 0 5.4 6.3V8.6a8 8 0 0 0 4.7 1.5V6.8a4.7 4.7 0 0 1-4.7-4.8Z" />
    </svg>
  )
}
