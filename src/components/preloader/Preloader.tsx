'use client'

import { useEffect, useRef, useState } from 'react'
import { PRELOADER_CLASS, PRELOADER_KEY } from './boot'
import './preloader.css'

/** Najkraće i najduže trajanje učitavanja (ms) i trajanje kružnog prelaza (kao u CSS-u). */
const MIN_MS = 2600
const MAX_MS = 5500
const LEAVE_MS = 1100

/** Pahulje: položaj i brzina se računaju iz rednog broja (isto na serveru i u pregledaču). */
const flakes = (count: number, seed: number) =>
  Array.from({ length: count }, (_, i) => {
    const n = (k: number) => ((i + 1) * k + seed) % 101
    return {
      left: `${n(37)}%`,
      width: `${3 + (n(13) % 6)}px`,
      opacity: 0.45 + (n(29) % 50) / 100,
      animationDuration: `${3.5 + (n(17) % 45) / 10}s`,
      animationDelay: `-${(n(53) % 80) / 10}s`,
      '--drift': `${(n(23) % 60) - 30}px`,
    } as React.CSSProperties
  })

const SKY = flakes(44, 7)
const GLOBE = flakes(26, 31)

/**
 * Praznični uvodni ekran: snežna kugla, logo, traka učitavanja i kružni prelaz u sajt.
 * Prikazuje se samo pri ulasku na sajt (jednom po poseti, vidi boot.ts); kasnija kretanja po
 * sajtu ga ne pokreću. Klik ili tipka Escape preskaču ga.
 */
export function Preloader() {
  const [gone, setGone] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const barRef = useRef<HTMLSpanElement>(null)
  const percentRef = useRef<HTMLSpanElement>(null)
  const skipRef = useRef<() => void>(() => {})

  useEffect(() => {
    const root = document.documentElement
    if (!root.classList.contains(PRELOADER_CLASS)) {
      // Nije ulazak na sajt: komponenta se uklanja posle hidratacije
      const t = setTimeout(() => setGone(true), 0)
      return () => clearTimeout(t)
    }
    try {
      sessionStorage.setItem(PRELOADER_KEY, '1')
    } catch {}

    let ready = false
    let finished = false
    let frame = 0
    let leaveTimer: ReturnType<typeof setTimeout>
    let progress = 0
    const start = performance.now()

    const image = new Image()
    const pageLoaded = new Promise<void>((resolve) => {
      if (document.readyState === 'complete') resolve()
      else window.addEventListener('load', () => resolve(), { once: true })
    })
    const imageLoaded = new Promise<void>((resolve) => {
      image.onload = image.onerror = () => resolve()
      image.src = window.matchMedia('(max-aspect-ratio: 1/1)').matches
        ? '/preloader/kugla-mobile.webp'
        : '/preloader/kugla.webp'
    })
    void Promise.all([pageLoaded, imageLoaded]).then(() => (ready = true))

    const leave = () => {
      if (finished) return
      finished = true
      cancelAnimationFrame(frame)
      paint(100)
      setLeaving(true)
      leaveTimer = setTimeout(() => {
        root.classList.remove(PRELOADER_CLASS)
        setGone(true)
      }, LEAVE_MS + 250)
    }
    const paint = (value: number) => {
      if (barRef.current) barRef.current.style.transform = `scaleX(${value / 100})`
      if (percentRef.current) percentRef.current.textContent = `${Math.round(value)}%`
    }
    const tick = (now: number) => {
      const elapsed = now - start
      // Do 92% prati vreme; do 100% stiže tek kad su stranica i slika učitane
      const goal =
        (ready && elapsed >= MIN_MS) || elapsed >= MAX_MS
          ? 100
          : Math.min(92, 100 * (1 - Math.exp(-elapsed / 1100)))
      progress += (goal - progress) * 0.09
      if (goal === 100 && progress > 99.4) return leave()
      paint(progress)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    // U pozadinskoj kartici animacije stoje, pa tajmer garantuje kraj
    const hardStop = setTimeout(leave, MAX_MS + 800)

    skipRef.current = leave
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && leave()
    window.addEventListener('keydown', onKey)

    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(hardStop)
      clearTimeout(leaveTimer)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  if (gone) return null
  return (
    <div
      className={`ng-pre ${leaving ? 'is-leaving' : ''}`}
      role="status"
      aria-label="Učitavanje sajta"
      onClick={() => skipRef.current()}
    >
      <div className="ng-pre__stage" aria-hidden>
        <div className="ng-pre__art">
          <div className="ng-pre__image" />
          <div className="ng-pre__globe">
            {GLOBE.map((style, i) => (
              <i key={i} style={style} />
            ))}
            <b />
          </div>
        </div>
        <div className="ng-pre__snow">
          {SKY.map((style, i) => (
            <i key={i} style={style} />
          ))}
        </div>
        <div className="ng-pre__panel">
          <span className="ng-pre__logo" />
          <span className="ng-pre__bar">
            <span ref={barRef} />
          </span>
          <span className="ng-pre__text">
            Pakujemo praznične čarape <span ref={percentRef}>0%</span>
          </span>
        </div>
      </div>
    </div>
  )
}
