import { timingSafeEqual } from 'node:crypto'

/** Poređenje tajne u konstantnom vremenu (bez otkrivanja dužine poklapanja). */
export function sameSecret(given: string, expected: string) {
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}
