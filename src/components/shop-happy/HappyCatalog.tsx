'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { HappyButton } from '@/components/home-happy/HappyButton'
import { HappyProductCard } from '@/components/home-happy/HappyProductCard'
import { Sheet } from '@/components/ui/Sheet'
import {
  PAGE_SIZE,
  SORTS,
  applyFilters,
  facetIndex,
  facetOptions,
  isTermo,
  parseFilters,
  pluralProizvod,
  sortProducts,
  type ListingProduct,
  type SortKey,
} from '@/lib/catalog/listing-shared'
import { HappyFilterPanel } from './HappyFilterPanel'

export type CatalogLink = { label: string; href: string; active: boolean }
export type CatalogPromo = {
  src: string
  alt: string
  text: string | null
  label: string
  href: string
}

type Props = {
  slug: string
  /** Putanja liste (podrazumevano /kolekcije/{slug}); pretraga koristi /pretraga. */
  basePath?: string
  products: ListingProduct[]
  defaultSort: SortKey
  links: CatalogLink[]
  promo: CatalogPromo | null
  /** Poruka za kolekciju bez proizvoda; tada nema trake sa filterom ni broja proizvoda. */
  emptyText?: string
  /** Muške i ženske: grupa "Termo" na vrhu, ispod nje "Ostali modeli" (naslov sa leve strane). */
  groups?: boolean
}

/**
 * Lista proizvoda kolekcije u rasporedu originala (/gl/adults/socks):
 * traka "Filter | Sortiraj | Prikaz" + linkovi ka kolekcijama, broj proizvoda, mreža sa linijama 1px
 * (iste kartice kao na početnoj), promo kartica preko 2 kolone posle prvog reda, "Učitaj još".
 * Filteri, sortiranje i broj prikazanih su u adresi (?velicina=..&sort=..&strana=2), kao i ranije.
 */
export function HappyCatalog({
  query = {},
  fromUrl = false,
  ...props
}: Props & {
  query?: Record<string, string>
  /** Parametri se čitaju iz adrese u pregledaču (kolekcije), pa promena ne traži server */
  fromUrl?: boolean
}) {
  const router = useRouter()
  // Kolekcije: samo se menja adresa (Next.js je osluškuje). router.push je i sa scroll: false
  // vraćao stranicu na vrh posle "Učitaj još". Pretraga filtrira na serveru, pa tamo ostaje.
  const go = (href: string) => {
    if (fromUrl) window.history.pushState(null, '', href)
    else router.push(href, { scroll: false })
  }
  const { slug, products } = props
  const base = props.basePath ?? `/kolekcije/${slug}`
  const { filters, sort, page } = parseFilters(query)
  const activeSort: SortKey = sort ?? props.defaultSort
  const sorted = sortProducts(applyFilters(products, filters), activeSort)
  // Termo modeli idu prvi, da budu na prvoj strani i kad je izabrano drugo sortiranje.
  const filtered = props.groups
    ? [...sorted.filter(isTermo), ...sorted.filter((p) => !isTermo(p))]
    : sorted
  const shown = Math.min(filtered.length, page * PAGE_SIZE)
  const visible = filtered.slice(0, shown)
  const [view, setView] = useState<'default' | 'images'>('default')
  const [filterOpen, setFilterOpen] = useState(false)

  const activeFilters =
    filters.sizes.length +
    filters.colors.length +
    filters.category.length +
    filters.pattern.length +
    filters.length.length +
    (filters.price ? 1 : 0)

  const hrefWith = (changes: Record<string, string | null>) => {
    const p = new URLSearchParams(query)
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) p.delete(k)
      else p.set(k, v)
    }
    const qs = p.toString()
    return `${base}${qs ? `?${qs}` : ''}`
  }

  const promoAt = props.promo && view === 'default' && visible.length > 4 ? 4 : -1

  if (props.emptyText) {
    return (
      <div className="hh-empty hh-empty--soon">
        <h2 className="hh-h5 hh-upper">{props.emptyText}</h2>
        <HappyButton href="/kolekcije/sve" tone="black">
          Pogledaj sve čarape
        </HappyButton>
      </div>
    )
  }

  return (
    <>
      <div className="hh-tools">
        <div className="hh-tools__group">
          <button
            type="button"
            className="hh-tool"
            onClick={() => setFilterOpen(true)}
            aria-haspopup="dialog"
          >
            <FilterIcon />
            <span className="hh-tool__label hh-tool__label--always">
              Filter{activeFilters ? ` (${activeFilters})` : ''}
            </span>
          </button>
          <span className="hh-tool__sep" aria-hidden />
          <SortMenu
            current={activeSort}
            hrefFor={(s) => hrefWith({ sort: s === props.defaultSort ? null : s, strana: null })}
            onNavigate={go}
          />
          <span className="hh-tool__sep" aria-hidden />
          <ViewMenu view={view} onChange={setView} />
        </div>
        {props.links.length ? (
          <nav className="hh-tools__links" aria-label="Kolekcije">
            {props.links.map((l) => (
              <Link key={l.href} href={l.href} aria-current={l.active ? 'page' : undefined}>
                {l.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </div>

      <p className="hh-count" aria-live="polite">
        {pluralProizvod(filtered.length)}
      </p>

      {visible.length && props.groups ? (
        <>
          {(
            [
              ['Termo', visible.filter(isTermo)],
              ['Ostali modeli', visible.filter((p) => !isTermo(p))],
            ] as const
          )
            .filter(([, items]) => items.length)
            .map(([title, items], _i, all) => (
              <div key={title} className={all.length > 1 ? 'hh-group' : undefined}>
                {all.length > 1 ? <h2 className="hh-group__title">{title}</h2> : null}
                <ProductGrid
                  items={items}
                  view={view}
                  promo={title === 'Termo' ? null : props.promo}
                  promoAt={title === 'Termo' ? -1 : items.length > 4 && view === 'default' ? 4 : -1}
                />
              </div>
            ))}
        </>
      ) : visible.length ? (
        <ProductGrid items={visible} view={view} promo={props.promo} promoAt={promoAt} />
      ) : (
        <div className="hh-empty">
          <p className="hh-text__body">Nema proizvoda za izabrane filtere.</p>
          <HappyButton
            href={query.q ? `${base}?q=${encodeURIComponent(query.q)}` : base}
            tone="black"
            className="hh-grid__more"
          >
            Obriši filtere
          </HappyButton>
        </div>
      )}

      {filtered.length > shown ? (
        <div className="hh-more">
          <p>
            Prikazano {shown} od {pluralProizvod(filtered.length)}.
          </p>
          <LoadMore href={hrefWith({ strana: String(page + 1) })} onNavigate={go} />
        </div>
      ) : null}

      <Sheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        side="left"
        label="Filteri"
        className="hh-filter-sheet max-w-[550px]! bg-neutral-200!"
      >
        {filterOpen ? (
          <div className="hh h-full">
            <HappyFilterPanel
              facets={facetOptions(products)}
              index={facetIndex(products)}
              selected={filters}
              onNavigate={go}
              onClose={() => setFilterOpen(false)}
            />
          </div>
        ) : null}
      </Sheet>
    </>
  )
}

function ProductGrid({
  items,
  view,
  promo,
  promoAt,
}: {
  items: ListingProduct[]
  view: 'default' | 'images'
  promo: CatalogPromo | null
  promoAt: number
}) {
  return (
    <ul className={`hh-grid ${view === 'images' ? 'hh-grid--images' : ''}`}>
      {items.map((product, i) => (
        <Cell key={product.id} index={i} promoAt={promoAt} promo={promo}>
          <HappyProductCard product={product} />
        </Cell>
      ))}
      {/* Pun poslednji red (bele ćelije umesto sive pozadine mreže) */}
      {Array.from(
        { length: fillCount(items.length + (promoAt >= 0 && promo ? 2 : 0), view) },
        (_, i) => (
          <li key={`empty-${i}`} className="hh-grid__cell" aria-hidden />
        ),
      )}
    </ul>
  )
}

/** Broj praznih ćelija do punog reda (4 kolone, ili 6 u prikazu "samo slike"; telefon popunjava 2/3). */
function fillCount(n: number, view: 'default' | 'images') {
  const cols = view === 'images' ? 6 : 4
  return (cols - (n % cols)) % cols
}

function Cell({
  index,
  promoAt,
  promo,
  children,
}: {
  index: number
  promoAt: number
  promo: CatalogPromo | null
  children: React.ReactNode
}) {
  return (
    <>
      {index === promoAt && promo ? (
        <li className="hh-mcard">
          <Link href={promo.href} className="contents">
            <div className="hh-media">
              <Image
                src={promo.src}
                alt={promo.alt}
                fill
                sizes="(min-width: 960px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="hh-mcard__content">
              {promo.text ? <p className="hh-mcard__text">{promo.text}</p> : null}
              <span className="hh-mcard__link">{promo.label}</span>
            </div>
          </Link>
        </li>
      ) : null}
      <li className="hh-grid__cell">{children}</li>
    </>
  )
}

function LoadMore({ href, onNavigate }: { href: string; onNavigate: (href: string) => void }) {
  return (
    <a
      href={href}
      className="hh-btn hh-btn--black"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        onNavigate(href)
      }}
    >
      Učitaj još proizvoda
      <span className="hh-btn__icon" aria-hidden>
        <svg viewBox="0 0 10 10" fill="none">
          <path d="M1.5 3.5 5 7l3.5-3.5" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </span>
    </a>
  )
}

function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)
      )
        close()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onDown)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onDown)
    }
  }, [open, close])
  return ref
}

function SortMenu({
  current,
  hrefFor,
  onNavigate,
}: {
  current: SortKey
  hrefFor: (s: SortKey) => string
  onNavigate: (href: string) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))
  return (
    <div className="hh-tool-wrap" ref={ref}>
      <button
        type="button"
        className="hh-tool"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
      >
        <SortIcon />
        <span className="hh-tool__label">Sortiraj</span>
        <span className="visually-hidden">: {SORTS[current]}</span>
      </button>
      {open ? (
        <div className="hh-menu" role="radiogroup" aria-label="Sortiraj">
          {(Object.keys(SORTS) as SortKey[]).map((key) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={key === current}
              onClick={() => {
                setOpen(false)
                onNavigate(hrefFor(key))
              }}
            >
              {SORTS[key]}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function ViewMenu({
  view,
  onChange,
}: {
  view: 'default' | 'images'
  onChange: (v: 'default' | 'images') => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useDismiss(open, () => setOpen(false))
  const options = [
    { value: 'default' as const, label: 'Podrazumevano', icon: <GridIcon /> },
    { value: 'images' as const, label: 'Samo slike', icon: <GridSmallIcon /> },
  ]
  return (
    <div className="hh-tool-wrap" ref={ref}>
      <button
        type="button"
        className="hh-tool"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
      >
        <GridIcon />
        <span className="hh-tool__label">Prikaz</span>
      </button>
      {open ? (
        <div className="hh-menu" role="radiogroup" aria-label="Prikaz">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={view === o.value}
              onClick={() => {
                onChange(o.value)
                setOpen(false)
              }}
            >
              {o.icon}
              {o.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** Isto, sa parametrima iz adrese (u <Suspense>, fallback je podrazumevani prikaz). */
export function HappyCatalogFromUrl(props: Props) {
  const params = useSearchParams()
  const pathname = usePathname()
  return (
    <HappyCatalog key={pathname} {...props} fromUrl query={Object.fromEntries(params.entries())} />
  )
}

function FilterIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M2 5h16M2 10h16M2 15h16" stroke="currentColor" strokeWidth="1.3" />
      <circle
        cx="13"
        cy="5"
        r="2"
        fill="var(--color-white)"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <circle
        cx="7"
        cy="10"
        r="2"
        fill="var(--color-white)"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <circle
        cx="12"
        cy="15"
        r="2"
        fill="var(--color-white)"
        stroke="currentColor"
        strokeWidth="1.3"
      />
    </svg>
  )
}

function SortIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path
        d="M6 3v14M6 3 3 6M6 3l3 3M14 17V3M14 17l-3-3M14 17l3-3"
        stroke="currentColor"
        strokeWidth="1.3"
      />
    </svg>
  )
}

function GridIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <circle cx="5.5" cy="5.5" r="3.5" />
      <circle cx="14.5" cy="5.5" r="3.5" />
      <circle cx="5.5" cy="14.5" r="3.5" />
      <circle cx="14.5" cy="14.5" r="3.5" />
    </svg>
  )
}

function GridSmallIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      {[3, 10, 17].flatMap((x) =>
        [3, 10, 17].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" />),
      )}
    </svg>
  )
}
