import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shop_collections" ADD COLUMN "home_image_id" integer;
  ALTER TABLE "shop_collections" ADD CONSTRAINT "shop_collections_home_image_id_media_id_fk" FOREIGN KEY ("home_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "shop_collections_home_image_idx" ON "shop_collections" USING btree ("home_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shop_collections" DROP CONSTRAINT "shop_collections_home_image_id_media_id_fk";
  
  DROP INDEX "shop_collections_home_image_idx";
  ALTER TABLE "shop_collections" DROP COLUMN "home_image_id";`)
}
