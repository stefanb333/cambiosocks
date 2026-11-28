import type { Metadata } from 'next'
import { HappyHome } from '@/components/home-happy/HappyHome'
import { Header } from '@/components/layout/Header'

export const metadata: Metadata = { alternates: { canonical: '/' } }

/**
 * Početna: header i footer su nepromenjeni; sadržaj između njih je u rasporedu
 * www.happysocks.com/gl/ (components/home-happy, docs/HAPPY-HOME.md).
 * Podaci dolaze iz istog CMS-a (global "Početna stranica", kolekcije, katalog, blog).
 */
export default async function HomePage() {
  return (
    <>
      <Header variant="overlay" />
      <main id="sadrzaj" className="relative">
        <HappyHome />
      </main>
    </>
  )
}
