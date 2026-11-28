/**
 * Zvezdice ocene (pet, popunjene prema proseku, npr. 4.8) i oblici reči za broj ocena/recenzija.
 * Bez stanja: koristi se i u serverskoj sekciji recenzija i u klijentskom delu stranice proizvoda.
 */
export function Stars({
  value,
  size = 'sm',
  label = true,
}: {
  value: number
  size?: 'sm' | 'md' | 'lg'
  label?: boolean
}) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100))
  const row = '★★★★★'
  return (
    <span
      className={`hh-stars hh-stars--${size}`}
      role={label ? 'img' : undefined}
      aria-label={label ? `Ocena ${value.toFixed(1)} od 5` : undefined}
      aria-hidden={label ? undefined : true}
    >
      <span aria-hidden className="hh-stars__bg">
        {row}
      </span>
      <span aria-hidden className="hh-stars__fg" style={{ width: `${pct}%` }}>
        {row}
      </span>
    </span>
  )
}

/** "1 ocene", "2-4 ocene", "5+ ocena" (11-14 ocena), za "Na osnovu N ..." */
export function ocenaWord(n: number) {
  const m10 = n % 10
  const m100 = n % 100
  return m10 >= 1 && m10 <= 4 && (m100 < 11 || m100 > 14) ? 'ocene' : 'ocena'
}

/** "1 recenzija", "2-4 recenzije", "5+ recenzija" (11-14 recenzija) */
export function recenzijaWord(n: number) {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return 'recenzija'
  return m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'recenzije' : 'recenzija'
}

/** "1 ocena", "2-4 ocene", "5+ ocena" (11-14 ocena), za broj ocena bez predloga */
export function ocenaCount(n: number) {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return 'ocena'
  return m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'ocene' : 'ocena'
}
