'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useMemo, useState } from 'react'
import { pluralProizvod, type Filters } from '@/lib/catalog/listing-shared'
import { formatPrice } from '@/lib/money'

type Option = { value: string; label: string }
type FacetRow = { s: string[]; c: string[]; k: string[]; d: string[]; l: string; p: number }

/**
 * Panel filtera kao na originalu (levi panel, siva podloga, talasasta desna ivica):
 * Cena (dvostruki klizač), Dužina (pločice sa ikonom kao "Length" na originalu), Veličina, Kategorije, Dezen, Boja; "Očisti sve filtere" i "Ok".
 * Logika je ista kao u CatalogToolbar (brojanje rezultata uživo, upis u adresu).
 */
export function HappyFilterPanel({
  facets,
  index,
  selected,
  onClose,
}: {
  facets: {
    sizes: string[]
    colors: { name: string; hex: string }[]
    category: Option[]
    pattern: Option[]
    length: Option[]
    price: [number, number]
  }
  index: FacetRow[]
  selected: Filters
  onClose: () => void
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [sizes, setSizes] = useState(selected.sizes)
  const [colors, setColors] = useState(selected.colors)
  const [category, setCategory] = useState(selected.category)
  const [pattern, setPattern] = useState(selected.pattern)
  const [length, setLength] = useState(selected.length ?? [])
  const [price, setPrice] = useState<[number, number]>(selected.price ?? facets.price)
  const priceActive = price[0] > facets.price[0] || price[1] < facets.price[1]

  const count = useMemo(
    () =>
      index.filter(
        (r) =>
          (!sizes.length || r.s.some((v) => sizes.includes(v))) &&
          (!colors.length || r.c.some((v) => colors.includes(v))) &&
          (!category.length || r.k.some((v) => category.includes(v))) &&
          (!pattern.length || r.d.some((v) => pattern.includes(v))) &&
          (!length.length || length.includes(r.l)) &&
          (!priceActive || (r.p >= price[0] && r.p <= price[1])),
      ).length,
    [index, sizes, colors, category, pattern, length, price, priceActive],
  )

  const toggle = (list: string[], set: (v: string[]) => void, value: string) =>
    set(list.includes(value) ? list.filter((v) => v !== value) : [...list, value])

  const apply = () => {
    const params = new URLSearchParams(searchParams.toString())
    const put = (key: string, values: string[]) =>
      values.length ? params.set(key, values.join(',')) : params.delete(key)
    put('velicina', sizes)
    put('boja', colors)
    put('kategorija', category)
    put('dezen', pattern)
    put('duzina', length)
    if (priceActive) params.set('cena', `${price[0]}-${price[1]}`)
    else params.delete('cena')
    params.delete('strana')
    const qs = params.toString()
    onClose()
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  const clear = () => {
    setSizes([])
    setColors([])
    setCategory([])
    setPattern([])
    setLength([])
    setPrice(facets.price)
  }

  return (
    <div className="hh-filter">
      <div className="hh-filter__head">
        <h2>Filteri</h2>
        <button
          type="button"
          className="hh-filter__close"
          onClick={onClose}
          aria-label="Zatvori filtere"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path d="M2 2l12 12M14 2 2 14" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>
      </div>

      <div className="hh-filter__body">
        {facets.price[1] > facets.price[0] ? (
          <Group title="Cena">
            <PriceRange
              min={facets.price[0]}
              max={facets.price[1]}
              value={price}
              onChange={setPrice}
            />
          </Group>
        ) : null}
        {facets.length.length ? (
          <Group title="Dužina" tiles>
            {facets.length.map((o) => {
              const available = index.some((r) => r.l === o.value)
              return (
                <button
                  key={o.value}
                  type="button"
                  role="checkbox"
                  aria-checked={length.includes(o.value)}
                  disabled={!available && !length.includes(o.value)}
                  onClick={() => toggle(length, setLength, o.value)}
                  className="hh-len"
                >
                  <SockIcon kind={o.value} />
                  <span>{o.label}</span>
                </button>
              )
            })}
          </Group>
        ) : null}
        {facets.sizes.length ? (
          <Group title="Veličina">
            {facets.sizes.map((v) => (
              <Chip key={v} active={sizes.includes(v)} onClick={() => toggle(sizes, setSizes, v)}>
                {v}
              </Chip>
            ))}
          </Group>
        ) : null}
        {facets.category.length ? (
          <Group title="Kategorije">
            {facets.category.map((o) => (
              <Chip
                key={o.value}
                active={category.includes(o.value)}
                onClick={() => toggle(category, setCategory, o.value)}
              >
                {o.label}
              </Chip>
            ))}
          </Group>
        ) : null}
        {facets.pattern.length ? (
          <Group title="Dezen">
            {facets.pattern.map((o) => (
              <Chip
                key={o.value}
                active={pattern.includes(o.value)}
                onClick={() => toggle(pattern, setPattern, o.value)}
              >
                {o.label}
              </Chip>
            ))}
          </Group>
        ) : null}
        {facets.colors.length ? (
          <Group title="Boja">
            {facets.colors.map((c) => (
              <Chip
                key={c.name}
                active={colors.includes(c.name)}
                onClick={() => toggle(colors, setColors, c.name)}
              >
                <span className="hh-chip-btn__dot" style={{ background: c.hex }} aria-hidden />
                {c.name}
              </Chip>
            ))}
          </Group>
        ) : null}
      </div>

      <div className="hh-filter__foot">
        <button type="button" className="hh-filter__clear" onClick={clear}>
          Očisti sve filtere
        </button>
        <button type="button" className="hh-filter__ok" onClick={apply}>
          Prikaži {pluralProizvod(count)}
        </button>
      </div>
    </div>
  )
}

function Group({
  title,
  tiles = false,
  children,
}: {
  title: string
  tiles?: boolean
  children: React.ReactNode
}) {
  return (
    <details open className="hh-filter__group">
      <summary>
        {title}
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
          <path d="M3 10.5 8 5.5l5 5" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      </summary>
      <div className={tiles ? 'hh-filter__tiles' : 'hh-filter__chips'}>{children}</div>
    </details>
  )
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={active}
      onClick={onClick}
      className="hh-chip-btn"
    >
      {children}
    </button>
  )
}

function PriceRange({
  min,
  max,
  value,
  onChange,
}: {
  min: number
  max: number
  value: [number, number]
  onChange: (v: [number, number]) => void
}) {
  const pct = (v: number) => ((v - min) / (max - min)) * 100
  return (
    <div style={{ width: '100%' }}>
      <div className="hh-range">
        <span className="hh-range__track" aria-hidden />
        <span
          className="hh-range__fill"
          style={{ left: `${pct(value[0])}%`, right: `${100 - pct(value[1])}%` }}
          aria-hidden
        />
        <input
          type="range"
          min={min}
          max={max}
          step={10}
          value={value[0]}
          aria-label="Najniža cena"
          onChange={(e) => onChange([Math.min(Number(e.target.value), value[1]), value[1]])}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={10}
          value={value[1]}
          aria-label="Najviša cena"
          onChange={(e) => onChange([value[0], Math.max(Number(e.target.value), value[0])])}
        />
      </div>
      <div className="hh-range__labels">
        <span>{formatPrice(value[0])}</span>
        <span>{formatPrice(value[1])}</span>
      </div>
    </div>
  )
}

/**
 * Ikona dužine (kao na originalu: obris noge i crna čarapa do određene visine).
 * Visina gornje ivice čarape: nazuvice 38, sport 26, regularne 24, 3/4 10 (viewBox 32x48).
 */
function SockIcon({ kind }: { kind: string }) {
  const top = kind === 'nazuvice' ? 38 : kind === '3-4' ? 10 : kind === 'sport' ? 26 : 24
  return (
    <svg width="32" height="48" viewBox="0 0 32 48" aria-hidden className="hh-len__icon">
      <path d={`M12 1V${top}M20 1V${top}`} fill="none" stroke="currentColor" strokeWidth="0.9" />
      <path
        d={`M12 ${top}V34c0 3.2-1.6 5-5 6.2-3.4 1.2-3.2 5.8.6 5.8H18.6c1.2 0 1.9-.7 1.9-1.9V${top}Z`}
        fill="currentColor"
      />
      {kind === 'sport' ? (
        <path
          d={`M12 ${top + 2.6}h8.5M12 ${top + 5.2}h8.5`}
          stroke="var(--hh-len-stripe, #fff)"
          strokeWidth="1.2"
        />
      ) : null}
    </svg>
  )
}
