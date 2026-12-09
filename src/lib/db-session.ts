import type { PayloadRequest } from 'payload'

export type RawDb = { execute: (q: unknown) => Promise<{ rows: unknown[] }> }

/**
 * Baza u okviru transakcije trenutnog zahteva (isto što radi Payload). Sirovi SQL u hook-u
 * MORA ovuda: upit preko `payload.db.drizzle` traži drugu vezu iz pool-a dok transakcija već drži
 * jednu, pa pri više istovremenih porudžbina svi čekaju jedni druge (zastoj, pronađen testom
 * opterećenja: 9 od 10 veza "idle in transaction").
 */
export async function dbOf(req: PayloadRequest): Promise<RawDb> {
  const adapter = req.payload.db as unknown as {
    drizzle: RawDb
    sessions?: Record<string, { db: RawDb } | undefined>
  }
  if (!req.transactionID) return adapter.drizzle
  return adapter.sessions?.[await req.transactionID]?.db ?? adapter.drizzle
}
