/**
 * Jednokratno: u navigaciji (Zaglavlje) stavke O nama, Blog, Kontakt i Česta pitanja postaju jedna
 * padajuća stavka "O nama". Ostale stavke ostaju kako jesu. Kasnije se menja u adminu:
 * Zaglavlje -> Stavke menija -> O nama -> Podstavke.
 * Pokretanje: [APPLY=1] npm run payload -- run scripts/nav-o-nama.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)

const CHILDREN = [
  { label: 'O nama', url: '/o-nama' },
  { label: 'Kontakt', url: '/kontakt' },
  { label: 'Blog', url: '/blog' },
  { label: 'Česta pitanja', url: '/cesta-pitanja' },
]
const GROUPED = new Set(CHILDREN.map((c) => c.url))

type Item = {
  label: string
  url?: string | null
  showCollections?: boolean | null
  children?: { label: string; url: string }[] | null
}

const header = await payload.findGlobal({ slug: 'header', depth: 0 })
const items = (header.navItems ?? []) as Item[]
console.log('pre:  ', items.map((i) => `${i.label} (${i.url})`).join(' | '))

const next: Item[] = []
let inserted = false
for (const item of items) {
  const grouped =
    GROUPED.has(item.url ?? '') || /^(o nama|blog|kontakt|česta pitanja)$/i.test(item.label.trim())
  if (!grouped) {
    next.push({
      label: item.label,
      url: item.url,
      showCollections: item.showCollections,
      children: (item.children ?? []).map((c) => ({ label: c.label, url: c.url })),
    })
    continue
  }
  if (!inserted) {
    next.push({ label: 'O nama', url: '/o-nama', showCollections: false, children: CHILDREN })
    inserted = true
  }
}
if (!inserted)
  next.push({ label: 'O nama', url: '/o-nama', showCollections: false, children: CHILDREN })

console.log(
  'posle:',
  next
    .map(
      (i) =>
        `${i.label} (${i.url})${i.children?.length ? ` [${i.children.map((c) => c.label).join(', ')}]` : ''}`,
    )
    .join(' | '),
)
if (APPLY) {
  await payload.updateGlobal({
    slug: 'header',
    context: { disableRevalidate: true },
    data: { navItems: next } as never,
  })
  console.log('primenjeno')
}
process.exit(0)
