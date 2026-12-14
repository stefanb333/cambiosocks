import 'server-only'

import type { Payload } from 'payload'

/**
 * Granica za ceo sajt: ako se u poslednjih sat vremena prijavilo previše adresa, novima se ne šalje
 * email (neko bi preko forme zatrpavao tuđe adrese i potrošio kvotu slanja).
 */
export async function welcomeAllowed(payload: Payload) {
  const { totalDocs } = await payload.count({
    collection: 'subscribers',
    overrideAccess: true,
    where: { createdAt: { greater_than: new Date(Date.now() - 3600_000).toISOString() } },
  })
  return totalDocs <= 100
}
