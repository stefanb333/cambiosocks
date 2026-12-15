import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

type Node = { text?: string; children?: Node[] }

const NEW = 'Fiskalni račun stiže na e-mail koji ste uneli pri poručivanju, čim preuzmete i platite pošiljku.'
const OLD = ['Fiskalni račun dobijate uz pošiljku.', 'Fiskalni račun stiže uz pošiljku']

function swap(n: Node): number {
  let count = 0
  if (n.text) {
    for (const old of OLD) {
      if (n.text.includes(old)) {
        n.text = n.text.replace(old, old.endsWith('.') ? NEW : NEW.replace(/\.$/, ''))
        count++
      }
    }
  }
  for (const c of n.children ?? []) count += swap(c)
  return count
}

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  const pages = await payload.find({ collection: 'pages', depth: 0, limit: 100, req })
  for (const page of pages.docs) {
    if (page._status !== 'published') continue
    const layout = JSON.parse(JSON.stringify(page.layout ?? [])) as typeof page.layout
    let changed = 0
    for (const block of layout ?? []) {
      if (block.blockType === 'richText') changed += swap(block.content.root as unknown as Node)
      if (block.blockType === 'faq')
        for (const item of block.items ?? [])
          for (const old of OLD)
            if (item.answer.includes(old)) {
              item.answer = item.answer.replace(old, old.endsWith('.') ? NEW : NEW.replace(/\.$/, ''))
              changed++
            }
    }
    if (!changed) continue
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { layout, _status: 'published' },
      context: { disableRevalidate: true },
      req,
    })
    payload.logger.info(`Račun na mejl: stranica ${page.slug}: ${changed}`)
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {}
