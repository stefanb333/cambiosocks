/**
 * Ograničenje broja slanja po IP adresi na celom sajtu (porudžbine, forme, recenzije su POST
 * zahtevi). Čitanje stranica (GET) se ne ograničava. Admin radi preko /api/media pri dodavanju
 * slika, pa je ta putanja izuzeta.
 */
export default async () => undefined

export const config = {
  path: '/*',
  excludedPath: ['/api/media', '/api/media/*'],
  method: ['POST'],
  rateLimit: { windowLimit: 90, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
