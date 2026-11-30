import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "home_page_pairs_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"link" varchar,
  	"image_id" integer NOT NULL,
  	"swap_image_id" integer
  );
  
  ALTER TABLE "home_page" ADD COLUMN "pairs_enabled" boolean DEFAULT true;
  ALTER TABLE "home_page" ADD COLUMN "pairs_heading" varchar;
  ALTER TABLE "home_page" ADD COLUMN "pairs_band_text" varchar;
  ALTER TABLE "home_page" ADD COLUMN "pairs_band_link_label" varchar;
  ALTER TABLE "home_page" ADD COLUMN "pairs_band_link" varchar;
  ALTER TABLE "home_page" ADD COLUMN "pairs_band_color" varchar DEFAULT '#f1350f';
  ALTER TABLE "home_page_pairs_items" ADD CONSTRAINT "home_page_pairs_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_page_pairs_items" ADD CONSTRAINT "home_page_pairs_items_swap_image_id_media_id_fk" FOREIGN KEY ("swap_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_page_pairs_items" ADD CONSTRAINT "home_page_pairs_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_page"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "home_page_pairs_items_order_idx" ON "home_page_pairs_items" USING btree ("_order");
  CREATE INDEX "home_page_pairs_items_parent_id_idx" ON "home_page_pairs_items" USING btree ("_parent_id");
  CREATE INDEX "home_page_pairs_items_image_idx" ON "home_page_pairs_items" USING btree ("image_id");
  CREATE INDEX "home_page_pairs_items_swap_image_idx" ON "home_page_pairs_items" USING btree ("swap_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "home_page_pairs_items" CASCADE;
  ALTER TABLE "home_page" DROP COLUMN "pairs_enabled";
  ALTER TABLE "home_page" DROP COLUMN "pairs_heading";
  ALTER TABLE "home_page" DROP COLUMN "pairs_band_text";
  ALTER TABLE "home_page" DROP COLUMN "pairs_band_link_label";
  ALTER TABLE "home_page" DROP COLUMN "pairs_band_link";
  ALTER TABLE "home_page" DROP COLUMN "pairs_band_color";`)
}
