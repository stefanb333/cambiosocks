/**
 * Jednokratno: jednobojne muške čarape (paketi od 12 pari, uključujući frotir) ostaju posebni
 * proizvodi, ali dobijaju istu "Grupu boja", pa stranica svakog prikazuje ostale boje.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/color-group-muske.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
const GROUP = 'muske-jednobojne-12'

const LABELS: Record<string, string> = {
  'klasicne-crne-muske-carape-12-pari': 'Crna',
  'klasicne-teget-muske-carape-12-pari': 'Teget',
  'muske-carape-u-tamnoplavoj-boji-12-pari': 'Tamnoplava',
  'klasicne-tamnosive-muske-carape-12-pari': 'Tamnosiva',
  'bez-muske-carape-12-pari': 'Bež',
  'muske-carape-u-bordo-boji-12-pari': 'Bordo',
  'muske-carape-u-boji-lesnika-12-pari': 'Lešnik',
  'muske-carape-u-boji-tamne-cokolade-12-pari': 'Tamna čokolada',
  'maslinastozelene-muske-carape-12-pari': 'Maslinastozelena',
  'bele-carape-za-svaki-dan-12-pari': 'Bela',
  'muske-frotir-carape-12-pari': 'Crna frotir',
  'muske-frotir-carape-sa-crtama-u-sivom-melanzu-12-pari': 'Sivi melanž frotir',
  'svetlosive-muske-frotir-carape-sa-crtama-12-pari': 'Svetlosiva frotir',
  'tamnosive-muske-frotir-carape-sa-crtama-12-pari': 'Tamnosiva frotir',
}

for (const [slug, label] of Object.entries(LABELS)) {
  const { docs } = await payload.find({
    collection: 'products',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  const doc = docs[0]
  if (!doc) {
    console.log('nema proizvoda', slug)
    continue
  }
  console.log(`${slug} -> ${label}`)
  if (APPLY)
    await payload.update({
      collection: 'products',
      id: doc.id,
      context: { disableRevalidate: true },
      data: { colorGroup: GROUP, colorLabel: label } as never,
    })
}
console.log(APPLY ? 'primenjeno' : 'samo pregled')
process.exit(0)
