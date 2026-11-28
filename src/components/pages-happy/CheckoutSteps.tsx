import Link from 'next/link'

const STEPS = [
  { key: 'korpa', label: 'Korpa', href: '/korpa' },
  { key: 'podaci', label: 'Podaci', href: '/porucivanje' },
  { key: 'potvrda', label: 'Potvrda', href: null },
] as const

/**
 * Koraci kupovine kao na originalu (/gl/checkout/cart: "Cart / Address / Payment"): tri stavke
 * centrirane, aktivna sa talasastim podvlačenjem, buduće sive. Prethodni koraci su linkovi.
 */
export function CheckoutSteps({ current }: { current: 'korpa' | 'podaci' | 'potvrda' }) {
  const idx = STEPS.findIndex((s) => s.key === current)
  return (
    <nav className="hh hh-steps" aria-label="Koraci kupovine">
      <ol>
        {STEPS.map((s, i) => (
          <li key={s.key}>
            {i < idx && s.href ? (
              <Link href={s.href}>{s.label}</Link>
            ) : (
              <span
                aria-current={i === idx ? 'step' : undefined}
                className={i > idx ? 'is-next' : undefined}
              >
                {s.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
