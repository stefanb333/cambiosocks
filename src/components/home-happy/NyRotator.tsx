'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'

const DEFAULT_INTERVAL = 5000

/**
 * Desne slike: smenjuju se na interval iz CMS-a (podrazumevano 5 sekundi) (prelaz preko providnosti, kao "image-flipper" na originalu).
 * Zaustavlja se na hover/fokus, kada stranica nije vidljiva i uz "smanji pokrete"; dugme za pauzu (WCAG 2.2.2).
 */
export function NyRotator({
  slides,
  href,
  label,
  interval = DEFAULT_INTERVAL,
}: {
  slides: { src: string; alt: string }[]
  href: string
  label: string
  interval?: number
}) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hover, setHover] = useState(false)

  useEffect(() => {
    if (slides.length < 2 || paused || hover) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') setIndex((i) => (i + 1) % slides.length)
    }, interval)
    return () => clearInterval(t)
  }, [slides.length, paused, hover, interval])

  return (
    <div
      className="hh-ny-hero__media hh-ny-rot"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
    >
      <Link href={href} aria-label={label} className="hh-ny-rot__link">
        {slides.map((s, i) => (
          <Image
            key={s.src}
            src={s.src}
            alt={i === index ? s.alt : ''}
            aria-hidden={i === index ? undefined : true}
            fill
            sizes="(min-width: 960px) 50vw, 100vw"
            className={i === index ? 'is-on' : ''}
          />
        ))}
      </Link>
      {slides.length > 1 ? (
        <button
          type="button"
          className="hh-ny-rot__pause"
          onClick={() => setPaused((v) => !v)}
          aria-label={paused ? 'Pokreni smenu slika' : 'Pauziraj smenu slika'}
          aria-pressed={paused}
        >
          {paused ? (
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
              <path d="M3 1.5v9l7-4.5z" fill="currentColor" />
            </svg>
          ) : (
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
              <path d="M3 1.5h2v9H3zM7 1.5h2v9H7z" fill="currentColor" />
            </svg>
          )}
        </button>
      ) : null}
    </div>
  )
}
