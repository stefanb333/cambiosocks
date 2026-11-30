/**
 * Jednokratno: isključuje sekciju "Pokloni za Novu godinu" na početnoj. Sadržaj ostaje u adminu
 * (Početna > Kartice poklona > Prikaži sekciju), pa može ponovo da se uključi.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/hide-gift-cards.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const home = await payload.findGlobal({ slug: 'home-page', depth: 0 })
console.log('sekcija', home.giftCards?.heading, '| prikazana:', home.giftCards?.enabled !== false)

if (process.env.APPLY) {
  await payload.updateGlobal({
    slug: 'home-page',
    context: { disableRevalidate: true },
    data: { giftCards: { ...home.giftCards, enabled: false } },
  })
}
console.log(process.env.APPLY ? 'isključeno' : 'samo pregled')
process.exit(0)
