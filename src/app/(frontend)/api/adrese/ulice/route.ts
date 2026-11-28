import { bexConfigured, streets } from '@/lib/bex'
import { titleCase } from '@/lib/bex-labels'

/**
 * Sve ulice jednog mesta iz BEX adresara (forma ih filtrira dok kupac kuca).
 * GET /api/adrese/ulice?mesto=2785 -> [{ id, name, old }]. Bez BEX ključa vraća prazan niz.
 */
export async function GET(req: Request) {
  const id = Number(new URL(req.url).searchParams.get('mesto'))
  if (!bexConfigured() || !Number.isInteger(id) || id <= 0) return Response.json([])
  try {
    const list = await streets(id)
    const data = list.map((s) => ({
      id: s.id,
      name: titleCase(s.name),
      old: s.oldName ? titleCase(s.oldName) : '',
    }))
    return Response.json(data, {
      headers: { 'cache-control': 'public, s-maxage=86400, stale-while-revalidate=604800' },
    })
  } catch {
    return Response.json([])
  }
}
