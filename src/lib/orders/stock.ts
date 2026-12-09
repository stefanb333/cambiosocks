import { sql } from '@payloadcms/db-postgres'
import { APIError, type PayloadRequest } from 'payload'
import { syncProductAggregates } from '@/lib/catalog/aggregates'
import { dbOf } from '@/lib/db-session'

type LineItem = {
  variant?: number | { id: number } | null
  quantity?: number | null
  sku?: string | null
  title?: string | null
}

const variantId = (item: LineItem) =>
  typeof item.variant === 'object' ? item.variant?.id : item.variant

/**
 * Skida (direction = -1) ili vraća (direction = 1) zalihu za stavke porudžbine.
 *
 * Izmena je jedan SQL upit po stavci (`stock = stock - n WHERE stock >= n`), pa dve istovremene
 * potvrde ne mogu da prodaju istu zalihu dvaput: baza zaključava red, a druga potvrda vidi već
 * umanjeno stanje. Ako ijedna stavka nema dovoljno zalihe, sve već skinute stavke se vraćaju i
 * porudžbina ostaje neizmenjena.
 */
export async function adjustStock(req: PayloadRequest, items: LineItem[], direction: -1 | 1) {
  const rows = []
  for (const item of items) {
    const id = variantId(item)
    if (!id || !item.quantity) continue
    const variant = await req.payload
      .findByID({ collection: 'variants', id, depth: 0, req, overrideAccess: true })
      .catch(() => null)
    if (!variant) continue // varijanta obrisana posle porudžbine: nema šta da se menja
    if (variant.trackInventory === false) continue
    rows.push({ variant, quantity: item.quantity, item })
  }

  // Uvek isti redosled zaključavanja (po ID-ju varijante), da dve porudžbine ne uđu u međusobno čekanje
  rows.sort((a, b) => a.variant.id - b.variant.id)

  const db = await dbOf(req)
  const done: typeof rows = []
  const short: typeof rows = []

  for (const row of rows) {
    const { variant, quantity } = row
    if (direction === 1) {
      await db.execute(
        sql`UPDATE variants SET stock = COALESCE(stock, 0) + ${quantity} WHERE id = ${variant.id}`,
      )
      done.push(row)
    } else if (variant.allowBackorder) {
      await db.execute(
        sql`UPDATE variants SET stock = COALESCE(stock, 0) - ${quantity} WHERE id = ${variant.id}`,
      )
      done.push(row)
    } else {
      const res = await db.execute(
        sql`UPDATE variants SET stock = stock - ${quantity} WHERE id = ${variant.id} AND COALESCE(stock, 0) >= ${quantity} RETURNING id`,
      )
      if (res.rows.length) done.push(row)
      else short.push(row)
    }
  }

  if (short.length) {
    // Vrati ono što je već skinuto (za slučaj da transakcija nije aktivna)
    for (const { variant, quantity } of done)
      await db.execute(
        sql`UPDATE variants SET stock = COALESCE(stock, 0) + ${quantity} WHERE id = ${variant.id}`,
      )
    const current = new Map<number, number>()
    for (const { variant } of short) {
      const fresh = await req.payload
        .findByID({ collection: 'variants', id: variant.id, depth: 0, req, overrideAccess: true })
        .catch(() => null)
      current.set(variant.id, fresh?.stock ?? 0)
    }
    const list = short
      .map(
        ({ variant, quantity, item }) =>
          `${item.title ?? variant.label} (${variant.sku ?? 'bez SKU'}): traženo ${quantity}, na stanju ${current.get(variant.id) ?? 0}`,
      )
      .join('; ')
    throw new APIError(`Nema dovoljno zalihe za potvrdu porudžbine: ${list}`, 400, undefined, true)
  }

  // Ukupna zaliha i dostupnost proizvoda (ranije ih je osvežavao hook varijante)
  const products = new Set(
    done
      .map(({ variant }) =>
        typeof variant.product === 'object' ? variant.product?.id : variant.product,
      )
      .filter((id): id is number => typeof id === 'number'),
  )
  for (const id of products) await syncProductAggregates(req.payload, id, req)
}
