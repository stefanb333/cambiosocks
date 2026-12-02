/**
 * Jednokratno: u kratkom opisu i SEO opisu članka "Tabela veličina čarapa" menja 41-46 u 41-45.
 * Telo članka se ne dira. Pokretanje: [APPLY=1] npm run payload -- run scripts/blog-velicina-excerpt.ts
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const APPLY = Boolean(process.env.APPLY)
const fix = (s?: string | null) =>
  s?.replace('oznaka 41-46 znači brojeve od 41 do 46', 'oznaka 41-45 znači brojeve od 41 do 45')

const post = await payload.findByID({ collection: 'posts', id: 5, depth: 0 })
const excerpt = fix(post.excerpt)
const description = fix(post.seo?.description)
console.log('excerpt:', excerpt)
console.log('meta:', description)
if (APPLY) {
  await payload.update({
    collection: 'posts',
    id: 5,
    data: {
      excerpt: excerpt ?? undefined,
      seo: { ...post.seo, description: fix(post.seo?.description) ?? undefined },
    },
    context: { disableRevalidate: true },
  })
  console.log('upisano')
}
process.exit(0)
