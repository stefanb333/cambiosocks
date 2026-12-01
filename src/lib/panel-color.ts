/** Heks boja u obliku #rgb ili #rrggbb. */
export const isHexColor = (value: string) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim())

/** Relativna svetlina boje (WCAG), od 0 (crna) do 1 (bela). */
function luminance(hex: string) {
  const raw = hex.slice(1)
  const full = raw.length === 3 ? [...raw].map((c) => c + c).join('') : raw
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(full.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * CSS promenljive za obojeni blok: pozadina iz CMS-a i čitljiva boja teksta (na svetlim bojama
 * crna, inače bela). Prazna ili neispravna vrednost: undefined, pa važi podrazumevana boja.
 */
export function panelStyle(color?: string | null): React.CSSProperties | undefined {
  const value = color?.trim()
  if (!value || !isHexColor(value)) return undefined
  return {
    '--panel-bg': value,
    '--panel-fg': luminance(value) > 0.35 ? '#000000' : '#ffffff',
  } as React.CSSProperties
}
