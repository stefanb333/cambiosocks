'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { CheckoutField } from '@/app/(frontend)/actions/checkout'
import { norm } from '@/lib/bex-labels'

type Place = { id: number; name: string; label: string; zip: string }
type StreetItem = { id: number; name: string; old: string }
type Option = { key: string; label: string; hint?: string }

type FieldProps = (name: CheckoutField) => {
  'aria-invalid': boolean
  'aria-describedby': string | undefined
  onBlur: (e: React.FocusEvent<HTMLInputElement>) => void
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
}

/**
 * Grad, poštanski broj i adresa sa predlozima iz BEX adresara (BEX preporučuje izbor iz njihovih
 * tabela, da pošiljka ne završi kod operatera na ispravci). Kupac i dalje može da upiše sve
 * slobodno; predlozi samo pomažu. Bez BEX ključa API vraća prazne liste i polja rade kao obična.
 * Izabrano mesto i ulica se upisuju tačno kao u adresaru, pa ih admin pri najavi upari po ID-ju.
 */
export function BexAddressFields({
  field,
  err,
}: {
  field: FieldProps
  err: (name: CheckoutField) => React.ReactNode
}) {
  const [city, setCity] = useState('')
  const [zip, setZip] = useState('')
  const [street, setStreet] = useState('')
  const [places, setPlaces] = useState<Place[]>([])
  const [placeId, setPlaceId] = useState<number | null>(null)
  const [streets, setStreets] = useState<StreetItem[]>([])
  const [open, setOpen] = useState<'city' | 'street' | null>(null)
  const [active, setActive] = useState(0)
  const streetRef = useRef<HTMLInputElement>(null)
  const uid = useId()

  // Predlozi mesta dok kupac kuca grad (sa malim zadrškom)
  useEffect(() => {
    if (placeId || norm(city).length < 2) return
    const ctrl = new AbortController()
    const t = setTimeout(() => {
      fetch(`/api/adrese/mesta?q=${encodeURIComponent(city)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : []))
        .then((d: Place[]) => setPlaces(Array.isArray(d) ? d : []))
        .catch(() => {})
    }, 150)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [city, placeId])

  // Ulice izabranog mesta (jednom po mestu, filtrira se u pregledaču)
  useEffect(() => {
    if (!placeId) return
    const ctrl = new AbortController()
    fetch(`/api/adrese/ulice?mesto=${placeId}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((d: StreetItem[]) => setStreets(Array.isArray(d) ? d : []))
      .catch(() => {})
    return () => ctrl.abort()
  }, [placeId])

  const cityOptions: Option[] = placeId
    ? []
    : places.map((p) => ({ key: String(p.id), label: p.label, hint: p.zip }))

  // Ulica bez kućnog broja: "Pante Gaj" iz "Pante Gaj" ili "Pante Gajića 22"
  const streetQuery = norm(street.replace(/\s+\d+\S*\s*$/, ''))
  const hasNumber = /\s\d+\S*\s*$/.test(street)
  const streetOptions: Option[] = useMemo(() => {
    if (!placeId || streetQuery.length < 2 || hasNumber) return []
    const words = streetQuery.split(' ')
    const hit = (s: string) => {
      const n = norm(s)
      if (n.startsWith(streetQuery)) return 0
      const parts = n.split(' ')
      return words.every((w) => parts.some((p) => p.startsWith(w))) ? 1 : -1
    }
    return streets
      .map((s) => {
        const a = hit(s.name)
        const b = s.old ? hit(s.old) : -1
        const score = a >= 0 ? a : b >= 0 ? b + 2 : -1
        return { s, score }
      })
      .filter((x) => x.score >= 0)
      .sort((x, y) => x.score - y.score || x.s.name.length - y.s.name.length)
      .slice(0, 8)
      .map(({ s }) => ({
        key: String(s.id),
        label: s.name,
        hint: s.old && hit(s.name) < 0 ? `ranije ${s.old}` : undefined,
      }))
  }, [placeId, streets, streetQuery, hasNumber])

  const options = open === 'city' ? cityOptions : open === 'street' ? streetOptions : []
  const listId = `${uid}-${open ?? 'x'}-lista`

  const pickCity = (o: Option) => {
    const p = places.find((x) => String(x.id) === o.key)
    if (!p) return
    setCity(p.label)
    setPlaceId(p.id)
    if (!zip && p.zip) setZip(p.zip)
    setOpen(null)
    // Ulica je posle grada: fokus ide u adresu
    requestAnimationFrame(() => streetRef.current?.focus())
  }
  const pickStreet = (o: Option) => {
    setStreet(`${o.label} `)
    setOpen(null)
    requestAnimationFrame(() => {
      const el = streetRef.current
      if (!el) return
      el.focus()
      el.setSelectionRange(el.value.length, el.value.length)
    })
  }

  const onKeyDown = (which: 'city' | 'street') => (e: React.KeyboardEvent<HTMLInputElement>) => {
    const list = which === 'city' ? cityOptions : streetOptions
    // Enter u polju za mesto ili ulicu nikad ne šalje porudžbinu (i dok predlozi još stižu)
    if (e.key === 'Enter' && (!list.length || open !== which)) {
      e.preventDefault()
      return
    }
    if (!list.length || open !== which) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => (i + 1) % list.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => (i - 1 + list.length) % list.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      ;(which === 'city' ? pickCity : pickStreet)(list[Math.min(active, list.length - 1)])
    } else if (e.key === 'Escape') {
      setOpen(null)
    }
  }

  const combo = (which: 'city' | 'street') => {
    const expanded = open === which && options.length > 0
    return {
      role: 'combobox' as const,
      'aria-autocomplete': 'list' as const,
      'aria-expanded': expanded,
      'aria-controls': expanded ? listId : undefined,
      'aria-activedescendant': expanded ? `${listId}-${active}` : undefined,
      onKeyDown: onKeyDown(which),
    }
  }

  const list = (which: 'city' | 'street') =>
    open === which && options.length > 0 ? (
      <ul id={listId} role="listbox" className="hh-co__sug">
        {options.map((o, i) => (
          <li
            key={o.key}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            className={i === active ? 'is-active' : undefined}
            // mousedown, da izbor stigne pre nego što polje izgubi fokus
            onMouseDown={(e) => {
              e.preventDefault()
              ;(which === 'city' ? pickCity : pickStreet)(o)
            }}
            onMouseEnter={() => setActive(i)}
          >
            <span>{o.label}</span>
            {o.hint ? <span className="hh-co__sug-hint">{o.hint}</span> : null}
          </li>
        ))}
      </ul>
    ) : null

  const cityField = field('city')
  const zipField = field('postalCode')
  const streetField = field('address1')

  return (
    <>
      <div className="hh-co__f hh-co__f--3q hh-co__f--sug">
        <label htmlFor="co-grad" className="hh-co__req">
          Mesto
        </label>
        <input
          id="co-grad"
          name="city"
          autoComplete="address-level2"
          placeholder="Počnite da kucate, npr. Novi Pazar"
          value={city}
          {...cityField}
          {...combo('city')}
          onChange={(e) => {
            setCity(e.target.value)
            setPlaceId(null)
            setStreets([])
            setActive(0)
            setOpen('city')
            cityField.onChange(e)
          }}
          onFocus={() => setOpen('city')}
          onBlur={(e) => {
            setOpen(null)
            cityField.onBlur(e)
          }}
        />
        {list('city')}
        {err('city')}
      </div>
      <div className="hh-co__f hh-co__f--q">
        <label htmlFor="co-pb" className="hh-co__req">
          Poštanski broj
        </label>
        <input
          id="co-pb"
          name="postalCode"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={5}
          value={zip}
          {...zipField}
          onChange={(e) => {
            setZip(e.target.value)
            zipField.onChange(e)
          }}
        />
        {err('postalCode')}
      </div>
      <div className="hh-co__f hh-co__f--sug">
        <label htmlFor="co-adresa" className="hh-co__req">
          Ulica i kućni broj
        </label>
        <input
          id="co-adresa"
          ref={streetRef}
          name="address1"
          autoComplete="address-line1"
          placeholder={placeId ? 'Počnite da kucate ulicu…' : 'Ulica i kućni broj…'}
          value={street}
          {...streetField}
          {...combo('street')}
          onChange={(e) => {
            setStreet(e.target.value)
            setActive(0)
            setOpen('street')
            streetField.onChange(e)
          }}
          onFocus={() => setOpen('street')}
          onBlur={(e) => {
            setOpen(null)
            streetField.onBlur(e)
          }}
        />
        {list('street')}
        {placeId && street && !hasNumber && open !== 'street' ? (
          <p className="hh-co__hint">Ne zaboravite kućni broj.</p>
        ) : null}
        {err('address1')}
      </div>
    </>
  )
}
