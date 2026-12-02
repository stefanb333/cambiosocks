'use client'

import { usePathname } from 'next/navigation'
import { useActionState, useCallback, useEffect, useId, useRef, useState } from 'react'
import { claimPopupDiscount, type PopupState } from '@/app/(frontend)/actions/popup'
import { HappyButton } from '@/components/home-happy/HappyButton'
import { PRELOADER_CLASS } from '@/components/preloader/boot'
import type { ReactNode } from 'react'
import './discount-popup.css'

export type DiscountPopupProps = {
  /** Slika (već iscrtana na serveru kroz CmsImage); prazno = popup bez slike */
  image: ReactNode
  /** Pozadina panela sa tekstom i boja teksta (iz CMS-a), prazno = Cambio plava */
  panelStyle?: React.CSSProperties
  delaySeconds: number
  repeatAfterDays: number
  heading: string
  text: string
  buttonLabel: string
  formHeading: string
  formText: string
  firstNameLabel: string
  lastNameLabel: string
  emailLabel: string
  submitLabel: string
  consentText: string
  successHeading: string
  successText: string
  copyLabel: string
  closeLabel: string
  /** Tekst malog prozorčića u uglu koji ostaje posle zatvaranja popupa */
  tabLabel: string
}

const STORAGE_KEY = 'cambio-discount-popup'
const DAY = 24 * 60 * 60 * 1000
/** Stranice na kojima se popup ne prikazuje: korpa i poručivanje */
const HIDDEN_ON = ['/porucivanje', '/korpa']

type Saved = { closedAt?: number; claimed?: boolean }
const read = (): Saved => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as Saved
  } catch {
    return {}
  }
}
const write = (value: Saved) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...read(), ...value }))
  } catch {
    // privatni režim: popup se samo ponovo pojavi pri sledećoj poseti
  }
}

const initial: PopupState = { status: 'idle', message: '' }

/**
 * Popup sa popustom u 3 koraka: (1) slika i poziv, (2) ime, prezime i e-mail, (3) kod za popust.
 * Pojavljuje se posle nekoliko sekundi (posle uvodnog ekrana); ko ga zatvori ne vidi ga narednih
 * N dana, a ko je dobio kod ne vidi ga više. Tekstovi, slika, boja i kod su u CMS-u.
 */
export function DiscountPopup(props: DiscountPopupProps) {
  const pathname = usePathname()
  const hidden = HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  const [open, setOpen] = useState(false)
  const [formStep, setFormStep] = useState(false)
  // Mali prozorčić u uglu: vidi se kad je popup zatvoren, a popust još nije preuzet
  const [pill, setPill] = useState(false)
  const [state, action, pending] = useActionState(claimPopupDiscount, initial)
  const [copied, setCopied] = useState(false)
  // Polja su kontrolisana: posle greške React ne briše ono što je posetilac već upisao
  const [values, setValues] = useState({ firstName: '', lastName: '', email: '' })
  const bind = (name: keyof typeof values) => ({
    name,
    value: values[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setValues((v) => ({ ...v, [name]: e.target.value })),
  })
  const dialogRef = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const titleId = useId()
  const descId = useId()

  const step = state.status === 'success' ? 3 : formStep ? 2 : 1

  // Pojavljivanje: posle uvodnog ekrana i zadatog kašnjenja, osim ako je već zatvoren ili iskorišćen
  useEffect(() => {
    if (hidden) return
    const saved = read()
    if (saved.claimed) return
    if (saved.closedAt && Date.now() - saved.closedAt < props.repeatAfterDays * DAY) {
      // localStorage se čita tek u pregledaču, pa se prozorčić uključuje u povratnom pozivu
      const t = setTimeout(() => setPill(true), 0)
      return () => clearTimeout(t)
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    let poll: ReturnType<typeof setInterval> | undefined
    const start = () => {
      timer = setTimeout(
        () => {
          returnFocus.current = document.activeElement as HTMLElement | null
          setOpen(true)
        },
        Math.max(0, props.delaySeconds) * 1000,
      )
    }
    const root = document.documentElement
    if (root.classList.contains(PRELOADER_CLASS)) {
      poll = setInterval(() => {
        if (!root.classList.contains(PRELOADER_CLASS)) {
          clearInterval(poll)
          start()
        }
      }, 300)
    } else {
      start()
    }
    return () => {
      clearTimeout(timer)
      clearInterval(poll)
    }
  }, [hidden, props.delaySeconds, props.repeatAfterDays])

  useEffect(() => {
    if (state.status === 'success') {
      write({ claimed: true })
    }
  }, [state.status])

  const close = useCallback(() => {
    setOpen(false)
    if (state.status !== 'success') {
      write({ closedAt: Date.now() })
      setPill(true)
    }
    returnFocus.current?.focus?.()
  }, [state.status])

  // Fokus u dijalog, Esc zatvara, Tab ostaje unutar dijaloga, stranica iza ne skroluje
  useEffect(() => {
    if (!open) return
    const dialog = dialogRef.current
    const focusables = () =>
      Array.from(
        dialog?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), a[href]',
        ) ?? [],
      )
    focusables()[1]?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return close()
      if (e.key !== 'Tab') return
      const items = focusables()
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [open, close])

  // Pri prelasku na sledeći korak fokus ide na prvo polje ili dugme tog koraka
  useEffect(() => {
    if (!open) return
    const target = dialogRef.current?.querySelector<HTMLElement>('[data-autofocus]')
    target?.focus()
  }, [step, open])

  const copy = async () => {
    if (!state.code) return
    try {
      await navigator.clipboard.writeText(state.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // kod je ispisan na ekranu, može da se prepiše
    }
  }

  if (hidden) return null
  if (!open) {
    return pill && state.status !== 'success' ? (
      <button
        type="button"
        className="dp-tab"
        onClick={(e) => {
          returnFocus.current = e.currentTarget
          setOpen(true)
        }}
      >
        <span className="dp-tab__icon" aria-hidden>
          %
        </span>
        {props.tabLabel}
      </button>
    ) : null
  }

  const heading = step === 1 ? props.heading : step === 2 ? props.formHeading : props.successHeading
  const text = step === 1 ? props.text : step === 2 ? props.formText : props.successText

  return (
    <div
      className="dp"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div
        ref={dialogRef}
        className={`dp__dialog dp__dialog--step${step}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
      >
        <button type="button" className="dp__close" onClick={close} aria-label="Zatvori">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden>
            <path d="m5 5 14 14M19 5 5 19" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
        {props.image ? <div className="dp__media">{props.image}</div> : null}
        <div className="dp__panel" style={props.panelStyle}>
          <h2 id={titleId} className="dp__title">
            {heading}
          </h2>
          <p id={descId} className="dp__text">
            {text}
          </p>

          {step === 1 ? (
            <HappyButton
              tone="yellow"
              block
              className="dp__cta"
              data-autofocus
              onClick={() => setFormStep(true)}
            >
              {props.buttonLabel}
            </HappyButton>
          ) : null}

          {step === 2 ? (
            <form action={action} className="dp__form" noValidate>
              <div className="dp__field">
                <label htmlFor={`${titleId}-first`}>{props.firstNameLabel}</label>
                <input
                  id={`${titleId}-first`}
                  {...bind('firstName')}
                  type="text"
                  autoComplete="given-name"
                  required
                  data-autofocus
                />
              </div>
              <div className="dp__field">
                <label htmlFor={`${titleId}-last`}>{props.lastNameLabel}</label>
                <input
                  id={`${titleId}-last`}
                  {...bind('lastName')}
                  type="text"
                  autoComplete="family-name"
                  required
                />
              </div>
              <div className="dp__field">
                <label htmlFor={`${titleId}-email`}>{props.emailLabel}</label>
                <input
                  id={`${titleId}-email`}
                  {...bind('email')}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  required
                />
              </div>
              <input
                type="text"
                name="hp_check"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden
                className="dp__hp"
              />
              <p role="alert" className="dp__error">
                {state.status === 'error' ? state.message : ''}
              </p>
              <HappyButton tone="yellow" block type="submit" disabled={pending}>
                {pending ? 'Slanje…' : props.submitLabel}
              </HappyButton>
              {props.consentText ? <p className="dp__note">{props.consentText}</p> : null}
            </form>
          ) : null}

          {step === 3 ? (
            <>
              <p className="dp__code" aria-live="polite">
                {state.code}
              </p>
              <div className="dp__actions">
                <HappyButton tone="yellow" block data-autofocus onClick={copy}>
                  {copied ? 'Kopirano' : props.copyLabel}
                </HappyButton>
                <button type="button" className="dp__link" onClick={close}>
                  {props.closeLabel}
                </button>
              </div>
            </>
          ) : null}

          <ol className="dp__steps" aria-label={`Korak ${step} od 3`}>
            {[1, 2, 3].map((n) => (
              <li key={n} className={n === step ? 'is-current' : n < step ? 'is-done' : ''} />
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}
