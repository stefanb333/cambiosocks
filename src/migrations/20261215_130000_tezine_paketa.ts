import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

const WEIGHTS: { product: number; size: string; grams: number }[] = [
  { product: 21, size: '47-50', grams: 540 },
  { product: 28, size: '37-41', grams: 435 },
  { product: 24, size: '47-50', grams: 635 },
]

export async function up({ payload, req }: MigrateUpArgs): Promise<void> {
  for (const w of WEIGHTS) {
    const { docs } = await payload.find({
      collection: 'variants',
      where: { and: [{ product: { equals: w.product } }, { option1: { equals: w.size } }] },
      limit: 50,
      pagination: false,
      depth: 0,
      req,
    })
    for (const v of docs) {
      if (v.weight) continue
      await payload.update({
        collection: 'variants',
        id: v.id,
        data: { weight: w.grams },
        context: { disableRevalidate: true },
        req,
      })
    }
    payload.logger.info(`Težine paketa: proizvod ${w.product}, ${w.size}: ${docs.length} varijanti`)
  }
}

export async function down(_args: MigrateDownArgs): Promise<void> {}
