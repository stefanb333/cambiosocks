import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shop_collections" ADD COLUMN "hero_color" varchar;
  ALTER TABLE "pages_blocks_story" ADD COLUMN "band_color" varchar;
  ALTER TABLE "_pages_v_blocks_story" ADD COLUMN "band_color" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shop_collections" DROP COLUMN "hero_color";
  ALTER TABLE "pages_blocks_story" DROP COLUMN "band_color";
  ALTER TABLE "_pages_v_blocks_story" DROP COLUMN "band_color";`)
}
