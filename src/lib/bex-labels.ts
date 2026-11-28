/** Velika slova, bez dijakritika i interpunkcije: "Pante Gajića" -> "PANTE GAJICA". */
export const norm = (s: string) =>
  s
    .toUpperCase()
    .replace(/Đ/g, 'DJ')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\bULICA\b|\bUL\.?(?=\s)/g, ' ')
    .replace(/[^A-Z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** BEX adresar piše velikim slovima: "PANTE GAJIĆA" -> "Pante Gajića". Rimski brojevi ostaju veliki. */
export function titleCase(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/(^|[\s(.\-/"])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase())
      // samo na kraju naziva ("Kralja Petra I"), da veznik "i" u sredini ostane mali
      .replace(/\b(i{1,3}|iv|vi{0,3}|ix|x{1,3})$/i, (r) => r.toUpperCase())
  )
}

/** "NIŠ-MEDIJANA" -> "Niš – Medijana" (deo grada), "NOVI PAZAR" -> "Novi Pazar". */
export function placeLabel(name: string): string {
  return titleCase(name).replace(/-/g, ' – ')
}
