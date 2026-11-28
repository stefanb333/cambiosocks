/**
 * Jednokratno (kopija -happy): kolekcija "Nova godina" i stavke navigacije kao na originalu
 * (mobilni bar: "Nova godina", "Odrasli"; desktop: "Kategorije" postaje "Odrasli" + link "Nova godina").
 * Samo sadržaj u CMS-u (zapis kolekcije i stavke menija), bez izmena šeme.
 * Kolekcija je automatska: tag "nova-godina" ILI tag "termo" (zimske čarape). Proizvodi se dodaju u
 * kolekciju tako što im se u adminu doda tag "nova-godina".
 * Pokretanje: npm run payload -- run scripts/happy-nova-godina.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const ctx = { disableRevalidate: true }

// 1) Kolekcija
const existing = await payload.find({
  collection: 'shop-collections',
  where: { slug: { equals: 'nova-godina' } },
  limit: 1,
  depth: 0,
})
let collectionId = existing.docs[0]?.id
if (!collectionId) {
  // Slika zaglavlja: glavna slika prve termo čarape
  const termo = await payload.find({
    collection: 'products',
    where: { tags: { in: ['termo'] } },
    limit: 1,
    depth: 0,
  })
  const gallery =
    (termo.docs[0] as { gallery?: { image?: number | { id: number } }[] } | undefined)?.gallery ??
    []
  const first = gallery[0]?.image
  const imageId = typeof first === 'object' && first ? first.id : first
  const created = await payload.create({
    collection: 'shop-collections',
    data: {
      title: 'Nova godina',
      slug: 'nova-godina',
      heroHeading: 'Nova godina',
      heroText: 'Tople čarape za praznične dane i poklone pod jelkom.',
      ...(imageId ? { image: imageId } : {}),
      type: 'automatic',
      match: 'any',
      rules: [
        { field: 'tags', value: 'nova-godina' },
        { field: 'tags', value: 'termo' },
      ],
      showInMenu: false,
    } as never,
    context: ctx,
  })
  collectionId = created.id
  console.log('kolekcija napravljena', collectionId)
} else {
  console.log('kolekcija postoji', collectionId)
}

// 2) Navigacija
const header = await payload.findGlobal({ slug: 'header', depth: 0 })
const items = (header.navItems ?? []) as {
  label: string
  url?: string | null
  showCollections?: boolean | null
  children?: unknown[]
}[]
const without = items.filter((i) => i.url !== '/kolekcije/nova-godina')
const next = without.flatMap((i) => {
  if (i.showCollections || i.label === 'Kategorije') {
    return [
      { label: 'Nova godina', url: '/kolekcije/nova-godina', showCollections: false, children: [] },
      { ...i, label: 'Odrasli' },
    ]
  }
  return [i]
})
await payload.updateGlobal({ slug: 'header', data: { navItems: next } as never, context: ctx })
console.log('meni:', next.map((i) => i.label).join(' | '))
process.exit(0)
