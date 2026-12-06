import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "card_tag" varchar;
  ALTER TABLE "products" ADD COLUMN "hide_card_tag" boolean DEFAULT false;
  ALTER TABLE "_products_v" ADD COLUMN "version_card_tag" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_hide_card_tag" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" DROP COLUMN "card_tag";
  ALTER TABLE "products" DROP COLUMN "hide_card_tag";
  ALTER TABLE "_products_v" DROP COLUMN "version_card_tag";
  ALTER TABLE "_products_v" DROP COLUMN "version_hide_card_tag";`)
}
