/**
 * Jednokratno: slika sa trakom ispod proizvoda na četiri kategorije (Kolekcija -> Slika ispod
 * proizvoda). Slike iz G:/WEB/cambio/ng (ili DIR). ONLY=slug obrađuje samo jednu kolekciju.
 * Pokretanje: [ONLY=muske-carape] npm run payload -- run scripts/collection-banners.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'
import fs from 'node:fs'
import path from 'node:path'

const payload = await getPayload({ config })
const DIR = process.env.DIR || 'G:/WEB/cambio/ng'
const ctx = { disableRevalidate: true }

const BANNERS: Record<
  string,
  { file: string; alt: string; text: string; ctaLabel: string; ctaUrl: string; color: string }
> = {
  'nova-godina': {
    file: 'jelka.webp',
    alt: 'Ilustracija novogodišnje jelke sa zlatnom zvezdom i crvenim i zelenim kuglama',
    text: 'Pod jelku idu stvari koje se stvarno nose. Termo čarape i praznični dezeni, u paketima od 12 pari za celu porodicu.',
    ctaLabel: 'Pogledaj sve čarape',
    ctaUrl: '/kolekcije/sve',
    color: '#1d5c3f',
  },
  'muske-carape': {
    file: 'kamin.webp',
    alt: 'Ilustracija kamina sa vatrom i tri crvene novogodišnje čarape',
    text: 'Topla kuća, tople noge. Muške čarape za odelo, posao i duge zimske večeri, sa pojačanom petom i prstima.',
    ctaLabel: 'Pogledaj novogodišnju kolekciju',
    ctaUrl: '/kolekcije/nova-godina',
    color: '#b3121b',
  },
  'zenske-carape': {
    file: 'kugla.webp',
    alt: 'Ilustracija snežne kugle sa jelkom i kućicama na prozoru dok pada sneg',
    text: 'Zima je iza prozora, a na nogama mekane čarape. Mašnice, tufne i termo pletiva, po četiri boje u paketu.',
    ctaLabel: 'Pogledaj novogodišnju kolekciju',
    ctaUrl: '/kolekcije/nova-godina',
    color: '#1d5c3f',
  },
  'sport-i-aktivne': {
    file: 'sanke.webp',
    alt: 'Ilustracija drvenih sanki pune poklona na snegu, sa jelkama u pozadini',
    text: 'Trening ne čeka proleće. Frotirsko stopalo, pojačana peta i bela boja koja ide uz sve patike.',
    ctaLabel: 'Pogledaj sve čarape',
    ctaUrl: '/kolekcije/sve',
    color: '#0462cd',
  },
}

const only = process.env.ONLY
for (const [slug, b] of Object.entries(BANNERS)) {
  if (only && only !== slug) continue
  const found = await payload.find({
    collection: 'shop-collections',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  const doc = found.docs[0]
  if (!doc) {
    console.log('nema kolekcije', slug)
    continue
  }
  const full = path.join(DIR, b.file)
  if (!fs.existsSync(full)) throw new Error(`Nema fajla: ${full}`)
  const media = await payload.create({
    collection: 'media',
    data: { alt: b.alt },
    filePath: full,
    context: ctx,
  })
  await payload.update({
    collection: 'shop-collections',
    id: doc.id,
    context: ctx,
    data: {
      banner: {
        image: media.id,
        title: null,
        text: b.text,
        ctaLabel: b.ctaLabel,
        ctaUrl: b.ctaUrl,
        bandColor: b.color,
      },
    } as never,
  })
  console.log('kolekcija', slug, 'slika', media.id, media.url)
}
process.exit(0)
