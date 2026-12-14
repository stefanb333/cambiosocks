import { bexConfigured, municipalities, norm, settlements } from '@/lib/bex'
import { placeLabel } from '@/lib/bex-labels'
import { clientIp } from '@/lib/client-ip'
import { rateLimit } from '@/lib/rate-limit'

/**
 * Predlozi mesta za formu poručivanja iz BEX adresara: po nazivu ili poštanskom broju.
 * GET /api/adrese/mesta?q=niš -> [{ id, name, label, zip }]. Bez BEX ključa vraća prazan niz.
 */
export async function GET(req: Request) {
  if (!rateLimit(`mesta:${await clientIp()}`, 120, 60 * 1000))
    return Response.json([], { status: 429 })
  const q = norm(new URL(req.url).searchParams.get('q') ?? '').slice(0, 40)
  if (!bexConfigured() || q.length < 2) return Response.json([])
  try {
    const [all, munis] = await Promise.all([settlements(), municipalities().catch(() => [])])
    // Sedište opštine (mesto koje nosi ime svoje opštine) ide prvo kad se traži po poštanskom broju
    const muniName = new Map(munis.map((m) => [m.id, norm(m.name)]))
    const isSeat = (s: (typeof all)[number], n: string) => {
      const m = muniName.get(s.municipalityId)
      return Boolean(m) && (n === m || n.startsWith(`${m} `))
    }
    const digits = /^\d+$/.test(q)
    const scored: { s: (typeof all)[number]; score: number }[] = []
    for (const s of all) {
      const n = norm(s.name)
      let score = -1
      if (digits) score = (s.zip ?? '').startsWith(q) ? (isSeat(s, n) ? 1 : 2) : -1
      else if (n === q) score = 0
      else if (n.startsWith(`${q} `)) score = 1
      else if (n.startsWith(q)) score = 2
      else if (n.split(' ').some((w) => w.startsWith(q))) score = 3
      if (score >= 0) scored.push({ s, score })
    }
    scored.sort((a, b) => a.score - b.score || a.s.name.length - b.s.name.length)
    const data = scored.slice(0, 10).map(({ s }) => ({
      id: s.id,
      name: s.name,
      label: placeLabel(s.name),
      zip: s.zip ?? '',
    }))
    return Response.json(data, {
      headers: { 'cache-control': 'public, s-maxage=86400, stale-while-revalidate=604800' },
    })
  } catch {
    return Response.json([])
  }
}
