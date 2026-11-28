import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'

export type HappyButtonTone =
  | 'black'
  | 'white'
  | 'white-red'
  | 'red-dark'
  | 'orange'
  | 'red'
  | 'black-yellow'
  | 'yellow'
  | 'blue'

type Common = {
  children: ReactNode
  tone?: HappyButtonTone
  className?: string
  /** Pun red (forme, korpa) */
  block?: boolean
}

type AsLink = Common & {
  href: string
  onClick?: ComponentProps<'a'>['onClick']
  'aria-disabled'?: boolean
}
type AsButton = Common & { href?: undefined } & Omit<
    ComponentProps<'button'>,
    'children' | 'className'
  >

/**
 * Jedinstveno dugme sajta u Happy Socks stilu ("button rounded"): 48px, radijus 2px, tačka levo
 * i strelica desno u boji teksta, hover menja pozadinu za 0.2s. Može biti link (href) ili <button>.
 * Zamenjuje stara pill dugmad (ui/Buttons.tsx) svuda gde se prikazuju.
 */
export function HappyButton(props: AsLink | AsButton) {
  const { children, tone = 'black', className = '', block = false } = props
  const cls = `hh-btn hh-btn--${tone} ${block ? 'hh-btn--block' : ''} ${className}`
  const inner = (
    <>
      <span className="hh-btn__icon" aria-hidden>
        <svg viewBox="0 0 10 10">
          <circle cx="5" cy="5" r="3.5" fill="currentColor" />
        </svg>
      </span>
      <span className="hh-btn__label">{children}</span>
      <span className="hh-btn__icon" aria-hidden>
        <svg viewBox="0 0 10 10" fill="none">
          <path d="M3.5 1.5 7 5l-3.5 3.5" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </span>
    </>
  )

  if (props.href !== undefined) {
    const { href, onClick } = props
    if (/^(https?:|mailto:|tel:)/.test(href)) {
      return (
        <a href={href} className={cls} onClick={onClick} aria-disabled={props['aria-disabled']}>
          {inner}
        </a>
      )
    }
    return (
      <Link href={href} className={cls} onClick={onClick} aria-disabled={props['aria-disabled']}>
        {inner}
      </Link>
    )
  }

  const {
    children: _c,
    tone: _t,
    className: _cl,
    block: _b,
    href: _h,
    type = 'button',
    ...rest
  } = props
  return (
    <button type={type} className={cls} {...rest}>
      {inner}
    </button>
  )
}
