'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import { useCart } from '@/components/cart/CartProvider'
import { ExtrasTextContext, SiteExtras, type SocialLink } from './SiteExtras'

export type NavItem = { label: string; url: string; children: { label: string; url: string }[] }

/** Stavka u glavnoj navigaciji (desktop i mobilni), odmah posle poslednje kolekcije (Odrasli). */
const GIFT_SET: NavItem = { label: 'Poklon set', url: '/kolekcije/poklon-set', children: [] }

/**
 * Navigacija bez "Početna" (logo vodi na početnu), sa "Poklon set" pored "Odrasli",
 * a ne u padajućem meniju.
 */
function prepareNav(items: NavItem[]): NavItem[] {
  const cleaned = items
    .filter((i) => i.url !== '/' && i.label.toLowerCase() !== 'početna')
    .map((i) => ({ ...i, children: i.children.filter((c) => c.url !== GIFT_SET.url) }))
  if (cleaned.some((i) => i.url === GIFT_SET.url)) return cleaned
  const at = cleaned.map((i) => i.url.startsWith('/kolekcije')).lastIndexOf(true) + 1
  return [...cleaned.slice(0, at), GIFT_SET, ...cleaned.slice(at)]
}

/** Klik na logo kad je već otvorena početna: Next tada ne vraća na vrh (posebno na telefonu), pa se skroluje ručno. */
function homeClick(onDone?: () => void) {
  return (e: React.MouseEvent) => {
    onDone?.()
    if (window.location.pathname === '/') {
      e.preventDefault()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }
}

type Props = {
  variant: 'overlay' | 'solid'
  items: NavItem[]
  searchPlaceholder: string
  /** Tekst crne trake iznad navigacije (npr. prag besplatne dostave); bez teksta nema trake. */
  bannerText?: string | null
  /** Newsletter u meniju (CMS > Zaglavlje) */
  extrasText?: { text?: string | null; note?: string | null }
  /** Društvene mreže za dno mobilnog menija (iz Podešavanja prodavnice). */
  socials?: SocialLink[]
  /** Proizvodi za predloge pretrage */
  searchIndex?: SearchItem[]
}

/**
 * Navigacija u rasporedu www.happysocks.com/gl/ (izmereno na 1440 i 390px), sa Cambio bojama:
 * - crna traka 40px sa porukom (tekst 14px) koja klizi zdesna nalevo, skroluje se sa stranom;
 * - plutajuća traka zalepljena za vrh (sticky), 15px od ivica (20px na desktopu), lebdi preko sadržaja:
 *   desktop: svetla traka sa logom i stavkama (padding 4/15, razmak 14, stavke 35px), desno polje
 *   za pretragu 48px i kutija korpe 48x48; mobilni: traka 48px sa logom, menijem, 3 stavke i korpom.
 * - meni sa podstavkama se otvara na hover/klik kao panel ispod trake (Escape i klik van zatvaraju).
 * "overlay" lebdi preko hero slike; "solid" ostavlja prostor visine navigacije ispod trake.
 */
export function HeaderClient({
  variant,
  items,
  searchPlaceholder,
  bannerText,
  socials = [],
  searchIndex = [],
  extrasText = {},
}: Props) {
  const overlay = variant === 'overlay'
  const nav = prepareNav(items)
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  // Zatvori meni pri promeni stranice (ažuriranje tokom rendera, bez efekta).
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) {
    setLastPath(pathname)
    setMenuOpen(false)
  }

  return (
    <SearchIndex.Provider value={searchIndex}>
      <ExtrasTextContext.Provider value={extrasText}>
        {bannerText ? (
          <div
            className="hs-marquee min-h-10 bg-black py-2 text-[14px] leading-6 text-white"
            style={{ paddingTop: 'calc(var(--safe-top) + 8px)' }}
          >
            <p>{bannerText}</p>
          </div>
        ) : null}

        {/* Nulta visina: traka lebdi preko sadržaja, a sticky je drži uz vrh pri skrolovanju. */}
        <header className="sticky top-0 z-40 h-0">
          <div className="px-[15px] pt-[15px] lg:px-5">
            {/* ---------- Mobilni i tablet ---------- */}
            {/* Mobilni: samo meni (levo), logo (sredina) i korpa (desno); meni se otvara kao panel ispod trake. */}
            <MobileBar
              open={menuOpen}
              onToggle={() => setMenuOpen((v) => !v)}
              onClose={() => setMenuOpen(false)}
              items={nav}
              placeholder={searchPlaceholder}
              socials={socials}
            />

            {/* ---------- Desktop ---------- */}
            <div className="hidden items-center justify-between gap-6 lg:flex">
              <DesktopNav items={nav} socials={socials} />
              <div className="flex items-center shadow-md">
                <SearchForm placeholder={searchPlaceholder} />
                <CartLink />
              </div>
            </div>
          </div>
        </header>

        {/* Ispod trake na stranicama bez hero slike ostaje prostor visine navigacije. */}
        {overlay ? null : <div aria-hidden className="h-[var(--header-h)]" />}
      </ExtrasTextContext.Provider>
    </SearchIndex.Provider>
  )
}

function DesktopNav({ items, socials }: { items: NavItem[]; socials: SocialLink[] }) {
  return (
    <nav aria-label="Glavna navigacija" className="relative">
      <ul className="flex items-center gap-[14px] rounded-[2px] bg-neutral-100 px-[15px] py-1 shadow-md">
        <li>
          <Link
            href="/"
            aria-label="Cambio, početna"
            className="flex h-[45px] items-center px-3"
            onClick={homeClick()}
          >
            <img
              src="/figma/logo-mark.svg"
              fetchPriority="low"
              alt=""
              width={19}
              height={30}
              className="h-[30px] w-auto"
            />
          </Link>
        </li>
        {items.map((item) => (
          <li key={item.label}>
            {item.children.length ? (
              <Dropdown item={item} socials={socials} />
            ) : (
              <Link
                href={item.url}
                className="hs-nav-link flex h-[35px] items-center rounded-[4px] px-3 text-[16px] whitespace-nowrap text-black"
              >
                {item.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Dropdown({ item, socials }: { item: NavItem; socials: SocialLink[] }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)
      )
        setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  // Zatvaranje sa malim zakašnjenjem: između dugmeta i panela je razmak (panel stoji ispod cele trake),
  // pa bi se meni inače zatvorio dok miš prelazi na njega.
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const hoverOpened = useRef(false)
  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    closeTimer.current = null
  }
  useEffect(() => cancelClose, [])

  // Samo jedan meni otvoren: kad se otvori drugi, ovaj se zatvara odmah (bez zakašnjenja).
  useEffect(() => {
    const onOther = (e: Event) => {
      if ((e as CustomEvent<string>).detail === id) return
      cancelClose()
      hoverOpened.current = false
      setOpen(false)
    }
    window.addEventListener('hs-dropdown-open', onOther)
    return () => window.removeEventListener('hs-dropdown-open', onOther)
  }, [id])
  useEffect(() => {
    if (open) window.dispatchEvent(new CustomEvent('hs-dropdown-open', { detail: id }))
  }, [open, id])

  return (
    <div
      ref={ref}
      onMouseEnter={() => {
        cancelClose()
        hoverOpened.current = true
        setOpen(true)
      }}
      onMouseLeave={() => {
        cancelClose()
        // Dok se kuca u polje u panelu (newsletter), panel ostaje otvoren.
        const typing =
          document.activeElement instanceof HTMLInputElement &&
          ref.current?.contains(document.activeElement)
        if (typing) return
        closeTimer.current = setTimeout(() => {
          hoverOpened.current = false
          setOpen(false)
        }, 250)
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        // Mišem je meni već otvoren na hover, pa klik ne sme da ga zatvori; tastaturom/dodirom se prebacuje.
        onClick={() => setOpen((v) => (hoverOpened.current ? true : !v))}
        className={`hs-nav-link flex h-[35px] items-center gap-1.5 rounded-[4px] px-3 text-[16px] whitespace-nowrap text-black ${open ? 'is-open' : ''}`}
      >
        {item.label}
      </button>
      {/* Panel kao na originalu: ispod trake, ista podloga, bez razmaka */}
      {/* before: nevidljiv "most" preko razmaka od 9px između trake i panela, da hover ne pukne */}
      <div
        id={id}
        hidden={!open}
        className="absolute top-full left-0 z-40 min-w-full before:absolute before:inset-x-0 before:bottom-full before:h-3 before:content-['']"
      >
        {/* Širina 640px kao na originalu; ispod linkova destinacija dostave, mreže i newsletter (plavo) */}
        <div className="w-[640px] max-w-[calc(100vw-40px)] overflow-hidden rounded-b-[2px] bg-neutral-100 shadow-md">
          <div className="px-4 pt-6 pb-10">
            <p className="px-3 pb-2 text-[12px] leading-5 text-neutral-700">{item.label}</p>
            <ul className="flex flex-col">
              {/* "Sve čarape" samo za grupe proizvoda (adresa grupe nije među podstavkama) */}
              {item.children.some((c) => c.url === item.url) ? null : (
                <li>
                  <Link href={item.url} className="hs-menu-link" onClick={() => setOpen(false)}>
                    Sve čarape
                  </Link>
                </li>
              )}
              {item.children.map((child) => (
                <li key={child.url}>
                  <Link href={child.url} className="hs-menu-link" onClick={() => setOpen(false)}>
                    {child.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <SiteExtras socials={socials} variant="menu" />
        </div>
      </div>
    </div>
  )
}

/** Lagani indeks proizvoda za predloge pretrage (pravi se na serveru u Header.tsx). */
export type SearchItem = { t: string; s: string; i: string | null; h: string }
const SearchIndex = createContext<SearchItem[]>([])

/** Isto pravilo kao normalizeSearch na serveru: mala slova, bez kvačica, razmaci umesto znakova. */
function norm(v: string) {
  return v
    .toLowerCase()
    .replace(/[čć]/g, 'c')
    .replace(/š/g, 's')
    .replace(/ž/g, 'z')
    .replace(/đ/g, 'dj')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/**
 * Pretraga kao na originalu: dok se kuca, ispod polja se otvara lista predloga (zelena traka
 * "Prikaži sve rezultate" 40px, pa redovi 45px sa sličicom 40px i nazivom 16px, linija #e4e4e4).
 * Strelice biraju predlog, Enter otvara izabrani (ili stranicu pretrage), Escape zatvara.
 */
function SearchForm({
  placeholder,
  mobile = false,
  autoFocus = false,
  onDone,
}: {
  placeholder: string
  mobile?: boolean
  autoFocus?: boolean
  onDone?: () => void
}) {
  const router = useRouter()
  const index = useContext(SearchIndex)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const boxRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const words = norm(q)
    .split(' ')
    .filter(Boolean)
    .map((w) => (w.length >= 4 ? w.replace(/(ih|im|[aeiou])$/, '') : w))
  const results =
    q.trim().length >= 2 && words.length
      ? index.filter((p) => words.every((w) => p.h.includes(w))).slice(0, 8)
      : []
  const show = open && q.trim().length >= 2

  useEffect(() => {
    if (!show) return
    const close = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [show])

  const go = (href: string) => {
    setOpen(false)
    setActive(-1)
    onDone?.()
    router.push(href)
  }
  const allHref = `/pretraga?q=${encodeURIComponent(q.trim())}`

  return (
    <div ref={boxRef} className={`hs-search ${mobile ? 'hs-search--mobile' : ''}`}>
      <form
        role="search"
        action="/pretraga"
        onSubmit={(e) => {
          e.preventDefault()
          if (show && active >= 0 && results[active]) return go(`/proizvodi/${results[active].s}`)
          if (!q.trim()) return
          go(allHref)
        }}
        className={
          mobile
            ? 'flex h-12 items-center gap-[5px] rounded-l-[4px] border-2 border-black bg-white px-4'
            : 'flex h-12 w-[min(335px,28vw)] items-center gap-[5px] rounded-l-[4px] bg-white/60 px-4 backdrop-blur-sm transition-[width] duration-500 ease-out focus-within:w-[min(420px,34vw)]'
        }
      >
        <label className="visually-hidden" htmlFor={mobile ? 'search-mobile' : 'search-desktop'}>
          Pretraga proizvoda
        </label>
        <input
          id={mobile ? 'search-mobile' : 'search-desktop'}
          name="q"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder={placeholder}
          value={q}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={show}
          aria-controls={listId}
          aria-activedescendant={show && active >= 0 ? `${listId}-${active}` : undefined}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
            setActive(-1)
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (!show) return
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((a) => Math.min(results.length - 1, a + 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((a) => Math.max(-1, a - 1))
            } else if (e.key === 'Escape') {
              e.stopPropagation()
              setOpen(false)
              setActive(-1)
            }
          }}
          className="h-full min-w-0 flex-1 bg-transparent text-[16px] leading-4 text-black outline-none placeholder:text-neutral-700"
        />
        <img
          src="/figma/nav-search.svg"
          fetchPriority="low"
          alt=""
          width={17}
          height={17.68}
          className="h-[17.68px] w-[17px] shrink-0 opacity-70"
        />
      </form>
      {show ? (
        <div className="hs-sugg">
          <Link
            href={allHref}
            className="hs-sugg__all"
            onClick={(e) => {
              e.preventDefault()
              go(allHref)
            }}
          >
            Prikaži sve rezultate
          </Link>
          <ul id={listId} role="listbox" aria-label="Predlozi pretrage">
            {results.length ? (
              results.map((p, i) => (
                <li key={p.s} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                  <Link
                    href={`/proizvodi/${p.s}`}
                    className={`hs-sugg__item ${i === active ? 'is-active' : ''}`}
                    tabIndex={-1}
                    onMouseEnter={() => setActive(i)}
                    onClick={(e) => {
                      e.preventDefault()
                      go(`/proizvodi/${p.s}`)
                    }}
                  >
                    <span className="hs-sugg__img">
                      {p.i ? (
                        <img src={p.i} alt="" width={40} height={40} decoding="async" />
                      ) : null}
                    </span>
                    <span className="hs-sugg__name">{p.t}</span>
                  </Link>
                </li>
              ))
            ) : (
              <li role="option" aria-selected={false} aria-disabled className="hs-sugg__none">
                Nema proizvoda za &bdquo;{q.trim()}&ldquo;
              </li>
            )}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

function CartLink() {
  const { count } = useCart()
  // Kao na originalu: ikona korpe vodi na stranicu korpe (nema bočne korpe).
  return (
    <Link
      href="/korpa"
      // Korpa se otvara kao sloj preko stranice: stranica iza ostaje na istom mestu.
      scroll={false}
      aria-label={count ? `Korpa, ${count} ${count === 1 ? 'artikal' : 'artikla'}` : 'Korpa'}
      className="group flex h-12 items-stretch rounded-r-[2px]"
    >
      <span className="flex w-12 items-center justify-center rounded-r-[2px] bg-neutral-100 transition-colors group-hover:bg-[#00bb53]">
        <img
          src="/figma/nav-cart-dark.svg"
          fetchPriority="low"
          alt=""
          width={24}
          height={24}
          className="icon-pop h-[22px] w-[22px]"
        />
      </span>
      {count ? (
        // key={count}: svaka promena broja ponovo pokreće animaciju "iskakanja"
        <span
          key={count}
          className="badge-pop flex w-12 items-center justify-center rounded-r-[2px] bg-[#00bb53] text-[14px] font-bold text-black"
        >
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
    </Link>
  )
}

/**
 * Mobilni meni kao na originalu: siva ploča nastavlja traku (ista širina, 15px od ivica), polje za
 * pretragu sa crnim okvirom, stavke 49px sa strelicom i linijom rgba(0,0,0,.15), podmeni sa strelicom
 * nazad i podebljanim naslovom, sivi deo sa društvenim mrežama i talasasta donja ivica.
 * Escape i klik van zatvaraju; dugme menija postaje X.
 */
function MobileBar({
  open,
  onToggle,
  onClose,
  items,
  placeholder,
  socials,
}: {
  open: boolean
  onToggle: () => void
  onClose: () => void
  items: NavItem[]
  placeholder: string
  socials: SocialLink[]
}) {
  const ref = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const [sub, setSub] = useState<NavItem | null>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (
        e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)
      )
        onClose()
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open, onClose])

  // Podmeni se zatvara zajedno sa menijem (ažuriranje tokom rendera, bez efekta).
  const [wasOpen, setWasOpen] = useState(open)
  if (wasOpen !== open) {
    setWasOpen(open)
    if (!open) setSub(null)
  }

  return (
    <div ref={ref} className="relative lg:hidden">
      {/* Kao na originalu: logo, ikonica menija sa lupom (otvara meni sa pretragom), linkovi kolekcija, korpa */}
      <div className={`hs-mbar ${open ? 'rounded-t-[2px]' : 'rounded-[2px] shadow-md'}`}>
        <Link
          href="/"
          aria-label="Cambio, početna"
          className="hs-mbar__logo"
          onClick={homeClick(onClose)}
        >
          <img src="/figma/logo-mark.svg" alt="" width={18} height={28} />
        </Link>
        <button
          type="button"
          className="hs-mbar__menu"
          aria-label={open ? 'Zatvori meni' : 'Otvori meni i pretragu'}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          {open ? <CloseIcon /> : <MenuSearchIcon />}
        </button>
        <nav className="hs-mbar__links" aria-label="Kolekcije">
          {items
            .filter((i) => i.url.startsWith('/kolekcije'))
            .map((i) => (
              <Link key={i.label} href={i.url} className="hs-mbar__link" onClick={onClose}>
                {i.label}
              </Link>
            ))}
        </nav>
        <div className="hs-mbar__cart">
          <CartLink />
        </div>
      </div>

      <div id={panelId} hidden={!open} className="hs-mmenu">
        <div className="hs-mmenu__scroll">
          {sub ? (
            <nav aria-label={sub.label}>
              <button
                type="button"
                className="hs-mmenu__back"
                onClick={() => setSub(null)}
                aria-label="Nazad"
              >
                <Chevron dir="left" />
              </button>
              <p className="hs-mmenu__title">{sub.label}</p>
              <ul>
                {sub.children.some((c) => c.url === sub.url) ? null : (
                  <li>
                    <Link href={sub.url} className="hs-mmenu__sublink is-muted" onClick={onClose}>
                      Sve čarape
                    </Link>
                  </li>
                )}
                {sub.children.map((c) => (
                  <li key={c.url}>
                    <Link href={c.url} className="hs-mmenu__sublink" onClick={onClose}>
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ) : (
            <>
              <div className="hs-mmenu__search">
                <SearchForm placeholder={placeholder} mobile onDone={onClose} />
              </div>
              <nav aria-label="Mobilna navigacija">
                <ul>
                  {items.map((item) => (
                    <li key={item.label}>
                      {item.children.length ? (
                        <button
                          type="button"
                          className="hs-mmenu__item"
                          onClick={() => setSub(item)}
                        >
                          {item.label}
                          <Chevron dir="right" />
                        </button>
                      ) : (
                        <Link href={item.url} className="hs-mmenu__item" onClick={onClose}>
                          {item.label}
                          <Chevron dir="right" />
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
              {/* Dno menija kao na originalu: destinacija dostave, mreže i newsletter */}
              <SiteExtras socials={socials} variant="menu" />
            </>
          )}
        </div>
        <div className="hs-mmenu__edge" aria-hidden />
      </div>
    </div>
  )
}

function Chevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg width="10" height="15" viewBox="0 0 10 15" fill="none" aria-hidden className="shrink-0">
      <path
        d={dir === 'right' ? 'M2 1.5 8 7.5l-6 6' : 'M8 1.5 2 7.5l6 6'}
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" stroke="#0f0f0f" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/** Ikonica menija sa lupom (dve linije i lupa), kao na originalu */
function MenuSearchIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M3 9.5h6M3 16.5h16" stroke="#0f0f0f" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="15.5" cy="7.5" r="4" stroke="#0f0f0f" strokeWidth="1.2" />
      <path d="m18.4 10.4 2.8 2.8" stroke="#0f0f0f" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}
