/**
 * Jednokratno: nove slike 4 kartice kategorija na početnoj, a kartica "Sport" postaje "Praznične"
 * i vodi na kolekciju "Nova godina". Kartice se prepoznaju po linku, redosled ostaje isti.
 * Ponovno pokretanje koristi već otpremljene slike. Posle primene sačuvati Početnu u adminu
 * (ili pokrenuti scripts/revalidate.mjs) da se sajt osveži.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/category-images-ny.ts
 */
import config from '@payload-config'
import path from 'node:path'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
const DIR = path.resolve(process.cwd(), 'scripts/assets/kategorije')
const context = { disableRevalidate: true }
const NY_URL = '/kolekcije/nova-godina'

const CARDS = [
  {
    match: ['/kolekcije/zenske-carape'],
    file: 'kategorija-za-nju.webp',
    alt: 'Za nju: teget ženske čarape sa imelom i crvenim usnama',
  },
  {
    match: ['/kolekcije/muske-carape'],
    file: 'kategorija-za-njega.webp',
    alt: 'Za njega: muške čarape sa novogodišnjim dezenom',
  },
  {
    match: ['/kolekcije/sport-i-aktivne', NY_URL],
    file: 'kategorija-praznicne.webp',
    alt: 'Praznične: tamnozelene muške čarape sa novogodišnjim dezenom',
    data: {
      title: 'Nova godina',
      tag1: 'Praznični dezeni',
      tag2: 'Praznične',
      text: 'Praznični dezeni i tople čarape za duge zimske dane, za tebe ili kao poklon pod jelkom.',
    },
    url: NY_URL,
  },
  {
    match: ['/kolekcije/poklon-set'],
    file: 'kategorija-poklon-set.webp',
    alt: 'Poklon set: novogodišnja kutija u obliku jelke i tri para čarapa',
  },
]

const nyCollection = await payload.find({
  collection: 'shop-collections',
  where: { slug: { equals: 'nova-godina' } },
  limit: 1,
  depth: 0,
})
if (!nyCollection.docs[0]) throw new Error('nema kolekcije nova-godina')

const home = await payload.findGlobal({ slug: 'home-page', depth: 0 })
const cards = home.categories?.cards ?? []
const planned = CARDS.map((plan) => {
  const index = cards.findIndex((c) => plan.match.includes(c.cta?.url ?? ''))
  if (index < 0) throw new Error('nema kartice sa linkom ' + plan.match[0])
  console.log('kartica', index + 1, cards[index].title, '->', plan.file, plan.url ?? '')
  return { ...plan, index }
})

if (APPLY) {
  for (const plan of planned) {
    const found = await payload.find({
      collection: 'media',
      // Skladište može da doda nastavak imenu (npr. "-1") pri ponovnom otpremanju
      where: { filename: { like: plan.file.replace('.webp', '') } },
      limit: 1,
      depth: 0,
    })
    const media =
      found.docs[0] ??
      (await payload.create({
        collection: 'media',
        data: { alt: plan.alt },
        filePath: path.join(DIR, plan.file),
        context,
      }))
    const card = cards[plan.index]
    cards[plan.index] = {
      ...card,
      ...plan.data,
      image: media.id,
      cta: { ...card.cta, url: plan.url ?? card.cta?.url },
    }
  }
  await payload.updateGlobal({
    slug: 'home-page',
    context,
    data: { categories: { ...home.categories, cards } } as never,
  })
}
console.log(APPLY ? 'primenjeno' : 'samo pregled')
process.exit(0)
