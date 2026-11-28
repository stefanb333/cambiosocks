import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shop_settings" ALTER COLUMN "delivery_estimate" SET DEFAULT '2 do 5 radnih dana';
  ALTER TABLE "shop_collections" ADD COLUMN "banner_image_id" integer;
  ALTER TABLE "shop_collections" ADD COLUMN "banner_title" varchar;
  ALTER TABLE "shop_collections" ADD COLUMN "banner_text" varchar;
  ALTER TABLE "shop_collections" ADD COLUMN "banner_cta_label" varchar;
  ALTER TABLE "shop_collections" ADD COLUMN "banner_cta_url" varchar;
  ALTER TABLE "shop_collections" ADD COLUMN "banner_band_color" varchar DEFAULT '#000000';
  ALTER TABLE "shop_collections" ADD CONSTRAINT "shop_collections_banner_image_id_media_id_fk" FOREIGN KEY ("banner_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "shop_collections_banner_banner_image_idx" ON "shop_collections" USING btree ("banner_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "shop_collections" DROP CONSTRAINT "shop_collections_banner_image_id_media_id_fk";
  
  DROP INDEX "shop_collections_banner_banner_image_idx";
  ALTER TABLE "shop_settings" ALTER COLUMN "delivery_estimate" SET DEFAULT '1 do 5 radnih dana';
  ALTER TABLE "shop_collections" DROP COLUMN "banner_image_id";
  ALTER TABLE "shop_collections" DROP COLUMN "banner_title";
  ALTER TABLE "shop_collections" DROP COLUMN "banner_text";
  ALTER TABLE "shop_collections" DROP COLUMN "banner_cta_label";
  ALTER TABLE "shop_collections" DROP COLUMN "banner_cta_url";
  ALTER TABLE "shop_collections" DROP COLUMN "banner_band_color";`)
}
