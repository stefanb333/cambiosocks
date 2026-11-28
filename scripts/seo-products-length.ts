/**
 * Jednokratno: SEO naslov i opis proizvoda kojima je naslov u pretrazi bio duži od 65 znakova
 * (sa " | Cambio čarape") ili opis duži od 160 znakova. Menja samo seo.title i seo.description.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/seo-products-length.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
const SHIP = 'Besplatna dostava za 2 do 5 radnih dana.'

const SEO: Record<string, [title: string | null, description: string]> = {
  'zenske-carape-sa-tufnama-i-prugama-12-pari': [
    'Ženske čarape sa tufnama i prugama (12 pari)',
    `Ženske čarape sa tufnama, tačkicama, prugama i naboranom ivicom. 12 pari u četiri dezena, u braon i krem tonovima. ${SHIP}`,
  ],
  'zenske-carape-na-sitne-tacke-12-pari': [
    null,
    `Ženske čarape na sitne tačkice koje idu uz svaku garderobu. 12 pari u četiri boje: crna, krem, teget i siva. ${SHIP}`,
  ],
  'zenske-termo-carape-sa-masnama-i-sirokom-ranflom-12-pari': [
    null,
    `Ženske čarape sa sitnim mašnicama i naboranom ivicom. 12 pari u četiri boje: teget, krem, tamnobraon i bež. ${SHIP}`,
  ],
  'zenske-termo-carape-sa-cveticima-12-pari': [
    'Ženske termo čarape sa cvetićima (12 pari)',
    `Termo čarape sa preklopljenom manžetnom, cvetićima i tačkicama. 12 pari u četiri boje: siva, teget, krem i braon. ${SHIP}`,
  ],
  'tamnosive-muske-frotir-carape-sa-crtama-12-pari': [
    'Tamnosive muške frotir čarape (12 pari)',
    `Tamnosive frotir čarape sa rebrastim crtama, za hladnije dane i duže nošenje. Pakovanje od 12 pari. ${SHIP}`,
  ],
  'svetlosive-muske-frotir-carape-sa-crtama-12-pari': [
    'Svetlosive muške frotir čarape (12 pari)',
    `Svetlosive frotir čarape sa tankim rebrastim crtama, mekane i udobne. Pakovanje od 12 pari. ${SHIP}`,
  ],
  'bele-sportske-carape-od-frotira-12-pari': [
    null,
    `Bele sportske frotir čarape za trening i rekreaciju, sa rebrastom nogavicom. 12 pari u dve veličine. ${SHIP}`,
  ],
  'zenske-termo-carape-sa-masnicama-paket-od-12-pari': [
    'Ženske termo čarape sa mašnicama (12 pari)',
    `Termo čarape sa širokom preklopljenom manžetnom i mašnicama. 12 pari u četiri boje: crna, braon, krem i bež. ${SHIP}`,
  ],
}

for (const [slug, [title, description]] of Object.entries(SEO)) {
  const found = await payload.find({
    collection: 'products',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  const doc = found.docs[0] as unknown as {
    id: number
    title: string
    seo?: Record<string, unknown>
  }
  if (!doc) {
    console.log('nema proizvoda', slug)
    continue
  }
  const t = title ?? (doc.seo?.title as string) ?? doc.title
  console.log(`${slug}\n  T(${t.length + 17}): ${t}\n  D(${description.length}): ${description}`)
  if (t.length + 17 > 65 || description.length > 160) throw new Error(`predugačko: ${slug}`)
  if (APPLY)
    await payload.update({
      collection: 'products',
      id: doc.id,
      context: { disableRevalidate: true },
      data: { seo: { ...(doc.seo ?? {}), ...(title ? { title } : {}), description } } as never,
    })
}
console.log(APPLY ? 'primenjeno' : 'samo pregled')
process.exit(0)
