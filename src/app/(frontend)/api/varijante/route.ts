import { NextResponse, type NextRequest } from 'next/server'
import { getProductBySlug } from '@/lib/catalog/product'
import { clientIp } from '@/lib/client-ip'
import { rateLimit } from '@/lib/rate-limit'

/** Opcije i varijante jednog proizvoda za brzo dodavanje u korpu sa kartice (isti keš kao stranica proizvoda). */
export async function GET(request: NextRequest) {
  if (!rateLimit(`varijante:${await clientIp()}`, 120, 60 * 1000)) {
    return NextResponse.json({ error: 'Previše zahteva.' }, { status: 429 })
  }
  const slug = (request.nextUrl.searchParams.get('slug') ?? '').slice(0, 200)
  const data = slug ? await getProductBySlug(slug) : null
  if (!data) return NextResponse.json({ error: 'Proizvod nije pronađen.' }, { status: 404 })
  return NextResponse.json({
    options: data.options,
    variants: data.variants.map(({ id, values, available }) => ({ id, values, available })),
  })
}
