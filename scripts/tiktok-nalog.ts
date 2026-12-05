/**
 * Jednokratno: upisuje TikTok nalog u Podešavanja prodavnice (ikonica u headeru i podnožju).
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/tiktok-nalog.ts, pa scripts/revalidate.mjs
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const URL = 'https://www.tiktok.com/@cambiosocks'

const s = await payload.findGlobal({ slug: 'shop-settings', depth: 0 })
console.log('pre:', { instagram: s.instagram, facebook: s.facebook, tiktok: s.tiktok })
if (process.env.APPLY) {
  await payload.updateGlobal({
    slug: 'shop-settings',
    context: { disableRevalidate: true },
    data: { tiktok: URL },
  })
  console.log('upisano', URL)
}
process.exit(0)
