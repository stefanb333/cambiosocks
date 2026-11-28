/**
 * Jednokratno (kopija -happy): hero i velika slika sa trakom u boji ispod slike (kao na originalu).
 * Uključuje traku ispod hero slike i popunjava tekstove ako su prazni. Pokretanje: npm run payload -- run scripts/happy-bands.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const home = await payload.findGlobal({ slug: 'home-page', depth: 0 })
console.log(
  'PRE',
  JSON.stringify({
    hero: { h: home.hero?.heading, s: home.hero?.subheading, show: home.hero?.showText },
    cta: {
      l1: home.ctaBanner?.headingLine1,
      l2: home.ctaBanner?.headingLine2,
      t: home.ctaBanner?.text,
      cta: home.ctaBanner?.cta,
    },
  }),
)
if (process.env.APPLY) {
  await payload.updateGlobal({
    slug: 'home-page',
    context: { disableRevalidate: true },
    data: {
      hero: {
        ...home.hero,
        showText: true,
        heading: home.hero?.heading || 'Cambio novogodišnja kolekcija',
        subheading: process.env.HERO_SUB || home.hero?.subheading,
        bandColor: '#000000',
      },
      ctaBanner: { ...home.ctaBanner, bandColor: process.env.CTA_COLOR || '#0462cd' },
    } as never,
  })
  console.log('primenjeno')
}
process.exit(0)
