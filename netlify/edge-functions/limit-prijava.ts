/**
 * Ograničenje pokušaja prijave i lozinki po IP adresi. Netlify ga primenjuje ispred servera i za
 * sve instance zajedno (limit u memoriji iz lib/rate-limit.ts važi samo za jednu instancu).
 * Zahtev se samo propušta dalje; preko limita Netlify vraća 429.
 */
export default async () => undefined

export const config = {
  path: [
    '/api/users/login',
    '/api/users/forgot-password',
    '/api/users/reset-password',
    '/api/users/first-register',
    '/api/otkljucaj',
  ],
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
}
