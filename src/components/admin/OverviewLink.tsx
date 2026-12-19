'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function OverviewLink() {
  const active = usePathname()?.replace(/\/$/, '') === '/admin'
  return (
    <Link href="/admin" className="cs-overview" aria-current={active ? 'page' : undefined}>
      Kontrolni panel
    </Link>
  )
}
