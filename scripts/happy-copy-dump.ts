/**
 * Samo čitanje (kopija -happy): ispisuje tekstove i SEO polja iz CMS-a u JSON, radi pregleda copy-ja.
 * Pokretanje: OUT=<fajl> npm run payload -- run scripts/happy-copy-dump.ts
 */
import config from '@payload-config'
import fs from 'node:fs'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const strip = (o: unknown): unknown =>
  JSON.parse(
    JSON.stringify(o, (k, v) =>
      ['createdAt', 'updatedAt', 'sizes', 'thumbnailURL'].includes(k) ? undefined : v,
    ),
  )
const home = await payload.findGlobal({ slug: 'home-page', depth: 0 })
const header = await payload.findGlobal({ slug: 'header', depth: 0 })
const footer = await payload.findGlobal({ slug: 'footer', depth: 0 })
const shop = await payload.findGlobal({ slug: 'shop-settings', depth: 0 })
const cols = await payload.find({ collection: 'shop-collections', limit: 50, depth: 0 })
const pages = await payload.find({ collection: 'pages', limit: 50, depth: 0 })
const prods = await payload.find({ collection: 'products', limit: 100, depth: 0 })
const posts = await payload.find({ collection: 'posts', limit: 50, depth: 0 })
const out = {
  home: strip(home),
  header: strip(header),
  footer: strip(footer),
  shop: strip(shop),
  collections: cols.docs.map((c) =>
    strip({
      id: c.id,
      slug: c.slug,
      title: c.title,
      heroHeading: (c as never)['heroHeading'],
      heroText: (c as never)['heroText'],
      description: (c as never)['description'],
      seo: (c as never)['seo'],
      image: (c as never)['image'],
      showInMenu: (c as never)['showInMenu'],
    }),
  ),
  pages: pages.docs.map((p) =>
    strip({ id: p.id, slug: p.slug, title: p.title, seo: (p as never)['seo'] }),
  ),
  products: prods.docs.map((p) =>
    strip({
      id: p.id,
      slug: p.slug,
      title: p.title,
      productType: (p as never)['productType'],
      shortDescription: (p as never)['shortDescription'],
      seo: (p as never)['seo'],
      tags: (p as never)['tags'],
    }),
  ),
  posts: posts.docs.map((p) =>
    strip({
      id: p.id,
      slug: p.slug,
      title: p.title,
      excerpt: (p as never)['excerpt'],
      seo: (p as never)['seo'],
    }),
  ),
}
fs.writeFileSync(process.env.OUT || 'copy-dump.json', JSON.stringify(out, null, 1))
console.log('ok', cols.docs.length, pages.docs.length, prods.docs.length, posts.docs.length)
process.exit(0)
