import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shop_collections" DROP COLUMN "banner_title";
  ALTER TABLE "shop_collections" DROP COLUMN "banner_band_color";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shop_collections" ADD COLUMN "banner_title" varchar;
  ALTER TABLE "shop_collections" ADD COLUMN "banner_band_color" varchar DEFAULT '#000000';`)
}
