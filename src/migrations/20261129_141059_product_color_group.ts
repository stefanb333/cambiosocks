import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products" ADD COLUMN "color_group" varchar;
  ALTER TABLE "products" ADD COLUMN "color_label" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_color_group" varchar;
  ALTER TABLE "_products_v" ADD COLUMN "version_color_label" varchar;
  CREATE INDEX "products_color_group_idx" ON "products" USING btree ("color_group");
  CREATE INDEX "_products_v_version_version_color_group_idx" ON "_products_v" USING btree ("version_color_group");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "products_color_group_idx";
  DROP INDEX "_products_v_version_version_color_group_idx";
  ALTER TABLE "products" DROP COLUMN "color_group";
  ALTER TABLE "products" DROP COLUMN "color_label";
  ALTER TABLE "_products_v" DROP COLUMN "version_color_group";
  ALTER TABLE "_products_v" DROP COLUMN "version_color_label";`)
}
