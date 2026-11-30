/**
 * Jednokratno: otprema slike iz scripts/assets/pokloni u Medije i popunjava sekciju
 * "Sreća u svakom paru" na početnoj. Ako sekcija već ima kartice, ništa ne menja (da ne pregazi
 * izmene iz admina). Posle otpremanja proverava da li su fajlovi stigli u skladište i ponavlja
 * ako nisu (D-069). Posle primene pokrenuti scripts/revalidate.mjs ili sačuvati Početnu u adminu.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/home-pairs.ts
 */
import config from '@payload-config'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'
import type { Media } from '@/payload-types'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
const DIR = path.resolve(process.cwd(), 'scripts/assets/pokloni')
// Svaki poziv dobija nov objekat: sa deljenim kontekstom samo prvi fajl stigne u skladište
const context = () => ({ disableRevalidate: true })
const SETS = '/kolekcije/poklon-set'

type Card = { title: string; link: string; file: string; alt: string; swap?: string }

const product = (slug: string) => `/proizvodi/${slug}`

// Kao na originalu: 1., 4. i 8. kartica smenjuju dve slike
const CARDS: Card[] = [
  {
    title: 'Poklon set Jelka',
    link: SETS,
    file: 'set-jelka',
    alt: 'Poklon kutija u obliku jelke',
    swap: 'Tri para novogodišnjih čarapa',
  },
  {
    title: 'Praznični dezen',
    link: '/kolekcije/nova-godina',
    file: 'praznicni-dezen',
    alt: 'Plave čarape sa prazničnim dezenom',
  },
  {
    title: 'Termo sa mašnicama',
    link: product('zenske-termo-carape-sa-masnicama-paket-od-12-pari'),
    file: 'termo-masnice',
    alt: 'Ženske termo čarape sa mašnicama u četiri boje',
  },
  {
    title: 'Poklon set Teget',
    link: SETS,
    file: 'set-teget',
    alt: 'Teget poklon kutija sa čarapama',
    swap: 'Četiri para čarapa iz teget kutije',
  },
  {
    title: 'Termo sa cvetićima',
    link: product('zenske-termo-carape-sa-cveticima-12-pari'),
    file: 'termo-cvetici',
    alt: 'Ženske termo čarape sa cvetićima u četiri boje',
  },
  {
    title: 'Mašne i široka ranfla',
    link: product('zenske-termo-carape-sa-masnama-i-sirokom-ranflom-12-pari'),
    file: 'siroka-ranfla',
    alt: 'Ženske čarape sa mašnama i širokom ranflom',
  },
  {
    title: 'Velika mašna',
    link: product('zenske-carape-sa-velikom-masnom-12-pari'),
    file: 'velika-masna',
    alt: 'Ženske čarape sa velikom mašnom u četiri boje',
  },
  {
    title: 'Poklon set Tufne',
    link: SETS,
    file: 'set-tufne',
    alt: 'Poklon kutija na tufne sa čarapama',
    swap: 'Četiri para čarapa iz kutije na tufne',
  },
]

const stored = async (doc: Media) => {
  if (!process.env.S3_BUCKET) return true // lokalno: fajlovi su u folderu media/
  const urls = [doc.url, ...Object.values(doc.sizes ?? {}).map((s) => s?.url)]
  for (const url of urls)
    if (url?.startsWith('http') && !(await fetch(url, { method: 'HEAD' })).ok) return false
  return true
}

async function media(file: string, alt: string): Promise<number> {
  // Prefiks "pokloni-" da se imena ne sudare sa postojećim slikama
  const filePath = path.join(DIR, `${file}.webp`)
  const name = `pokloni-${file}`
  const found = await payload.find({
    collection: 'media',
    where: { alt: { equals: alt } },
    limit: 1,
    depth: 0,
  })
  const upload = {
    name: `${name}.webp`,
    data: await readFile(filePath),
    mimetype: 'image/webp',
    size: 0,
  }
  upload.size = upload.data.length
  let doc =
    found.docs[0] ??
    (await payload.create({ collection: 'media', data: { alt }, file: upload, context: context() }))
  for (let attempt = 1; !(await stored(doc)); attempt++) {
    if (attempt > 3) throw new Error('slika nije stigla u skladište: ' + name)
    console.log('ponovo otpremam', name)
    doc = await payload.update({
      collection: 'media',
      id: doc.id,
      data: {},
      file: upload,
      context: context(),
    })
    await new Promise((resolve) => setTimeout(resolve, 3000))
  }
  return doc.id
}

const home = await payload.findGlobal({ slug: 'home-page', depth: 0 })
const filled = home.pairs?.items?.length ?? 0
console.log('kartica u sekciji:', filled, filled ? '(ne menjam)' : '-> dodajem ' + CARDS.length)

if (APPLY && !filled) {
  const items = []
  for (const c of CARDS) {
    items.push({
      title: c.title,
      link: c.link,
      image: await media(c.file, c.alt),
      swapImage: c.swap ? await media(`${c.file}-carape`, c.swap) : null,
    })
    console.log('slike spremne:', c.title)
  }
  await payload.updateGlobal({
    slug: 'home-page',
    context: context(),
    data: {
      pairs: {
        enabled: true,
        heading: 'Sreća u svakom paru',
        items,
        bandText: 'Pokloni na lak način:',
        bandLinkLabel: 'pogledaj novogodišnju kolekciju',
        bandLink: '/kolekcije/nova-godina',
        bandColor: '#f1350f',
      },
    },
  })
}
console.log(APPLY ? 'gotovo' : 'samo pregled')
process.exit(0)
