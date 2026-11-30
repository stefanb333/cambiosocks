'use client'

import { useEffect, useRef, useState } from 'react'

type Option = { value: string; disabled: boolean }

type Props = {
  id: string
  /** Naziv izbora (npr. "Veličina"), ujedno tekst dok ništa nije izabrano */
  label: string
  value: string
  options: Option[]
  onChange: (value: string) => void
}

/**
 * Padajući meni veličina kao na originalu (happysocks.com): bela traka od 40px, spisak odmah ispod
 * nje, a red pod mišem ili tastaturom je žut. Rasprodata veličina je siva i precrtana.
 * Tastatura: Enter, razmak ili strelice otvaraju, strelice biraju, Enter potvrđuje, Escape zatvara.
 */
export function SizeSelect({ id, label, value, options, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = `${id}-lista`

  // Klik ili dodir van menija ga zatvara
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  // Na telefonu i u niskoj koloni ceo spisak treba da se vidi
  useEffect(() => {
    if (open) document.getElementById(listId)?.scrollIntoView({ block: 'nearest' })
  }, [open, listId])

  const enabled = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0)
  const show = () => {
    const current = options.findIndex((o) => o.value === value)
    setActive(current >= 0 ? current : (enabled[0] ?? -1))
    setOpen(true)
  }
  const choose = (i: number) => {
    const option = options[i]
    if (!option || option.disabled) return
    onChange(option.value)
    setOpen(false)
  }
  const step = (direction: 1 | -1) => {
    const at = enabled.indexOf(active)
    const next = enabled[Math.min(Math.max(at + direction, 0), enabled.length - 1)]
    if (next !== undefined) setActive(next)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        show()
      }
      return
    }
    if (e.key === 'Tab') return setOpen(false)
    const keys: Record<string, () => void> = {
      ArrowDown: () => step(1),
      ArrowUp: () => step(-1),
      Home: () => setActive(enabled[0] ?? -1),
      End: () => setActive(enabled[enabled.length - 1] ?? -1),
      Enter: () => choose(active),
      ' ': () => choose(active),
      Escape: () => setOpen(false),
    }
    if (keys[e.key]) {
      e.preventDefault()
      keys[e.key]()
    }
  }

  return (
    <div className="hh-size" ref={rootRef}>
      <button
        type="button"
        id={id}
        className="hh-size__trigger"
        role="combobox"
        aria-label={value ? `${label}: ${value}` : label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        data-placeholder={value ? undefined : ''}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
      >
        <span>{value || label}</span>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
          <path d="M3.5 6.5 9 12l5.5-5.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </button>
      <ul id={listId} className="hh-size__list" role="listbox" aria-label={label} hidden={!open}>
        {options.map((o, i) => (
          <li
            key={o.value}
            id={`${listId}-${i}`}
            className="hh-size__option"
            role="option"
            aria-selected={o.value === value}
            aria-disabled={o.disabled || undefined}
            data-highlighted={i === active ? '' : undefined}
            onPointerMove={() => !o.disabled && setActive(i)}
            // Fokus ostaje na dugmetu
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => choose(i)}
          >
            <span>{o.value}</span>
            {o.disabled ? <span className="visually-hidden"> (rasprodato)</span> : null}
          </li>
        ))}
      </ul>
    </div>
  )
}
