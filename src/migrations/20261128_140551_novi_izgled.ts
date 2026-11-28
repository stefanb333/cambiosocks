import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "products_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "_products_v_version_features" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "home_page_showcase_right_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer NOT NULL
  );
  
  CREATE TABLE "home_page_gift_cards_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"title" varchar NOT NULL,
  	"text" varchar,
  	"link" varchar
  );
  
  ALTER TABLE "shop_settings" ALTER COLUMN "delivery_estimate" SET DEFAULT '1 do 5 radnih dana';
  ALTER TABLE "header" ADD COLUMN "banner_text" varchar;
  ALTER TABLE "header" ADD COLUMN "menu_newsletter_text" varchar DEFAULT 'Prijavite se na Cambio novosti i uzmite 10% popusta* na prvu porudžbinu, uz najnovije kolekcije i ponude.';
  ALTER TABLE "header" ADD COLUMN "menu_newsletter_note" varchar DEFAULT '*Popust se ne može kombinovati sa drugim ponudama.';
  ALTER TABLE "home_page" ADD COLUMN "hero_show_text" boolean DEFAULT true;
  ALTER TABLE "home_page" ADD COLUMN "hero_band_color" varchar DEFAULT '#000000';
  ALTER TABLE "home_page" ADD COLUMN "hero_link" varchar;
  ALTER TABLE "home_page" ADD COLUMN "showcase_enabled" boolean DEFAULT true;
  ALTER TABLE "home_page" ADD COLUMN "showcase_left_image_id" integer;
  ALTER TABLE "home_page" ADD COLUMN "showcase_left_title" varchar;
  ALTER TABLE "home_page" ADD COLUMN "showcase_left_text" varchar;
  ALTER TABLE "home_page" ADD COLUMN "showcase_left_link" varchar;
  ALTER TABLE "home_page" ADD COLUMN "showcase_right_interval" numeric DEFAULT 5;
  ALTER TABLE "home_page" ADD COLUMN "showcase_right_title" varchar;
  ALTER TABLE "home_page" ADD COLUMN "showcase_right_text" varchar;
  ALTER TABLE "home_page" ADD COLUMN "showcase_right_link" varchar;
  ALTER TABLE "home_page" ADD COLUMN "gift_cards_enabled" boolean DEFAULT true;
  ALTER TABLE "home_page" ADD COLUMN "gift_cards_heading" varchar;
  ALTER TABLE "home_page" ADD COLUMN "promo_band_enabled" boolean DEFAULT true;
  ALTER TABLE "home_page" ADD COLUMN "promo_band_image_id" integer;
  ALTER TABLE "home_page" ADD COLUMN "promo_band_title" varchar;
  ALTER TABLE "home_page" ADD COLUMN "promo_band_text" varchar;
  ALTER TABLE "home_page" ADD COLUMN "promo_band_cta_label" varchar DEFAULT 'Pogledaj kolekciju';
  ALTER TABLE "home_page" ADD COLUMN "promo_band_cta_link" varchar;
  ALTER TABLE "home_page" ADD COLUMN "promo_band_color" varchar DEFAULT '#1d5c3f';
  ALTER TABLE "home_page" ADD COLUMN "cta_banner_band_color" varchar DEFAULT '#0462cd';
  ALTER TABLE "shop_settings" ADD COLUMN "tiktok" varchar;
  ALTER TABLE "products_features" ADD CONSTRAINT "products_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_products_v_version_features" ADD CONSTRAINT "_products_v_version_features_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_products_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_page_showcase_right_slides" ADD CONSTRAINT "home_page_showcase_right_slides_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_page_showcase_right_slides" ADD CONSTRAINT "home_page_showcase_right_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_page_gift_cards_items" ADD CONSTRAINT "home_page_gift_cards_items_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_page_gift_cards_items" ADD CONSTRAINT "home_page_gift_cards_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_page"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "products_features_order_idx" ON "products_features" USING btree ("_order");
  CREATE INDEX "products_features_parent_id_idx" ON "products_features" USING btree ("_parent_id");
  CREATE INDEX "_products_v_version_features_order_idx" ON "_products_v_version_features" USING btree ("_order");
  CREATE INDEX "_products_v_version_features_parent_id_idx" ON "_products_v_version_features" USING btree ("_parent_id");
  CREATE INDEX "home_page_showcase_right_slides_order_idx" ON "home_page_showcase_right_slides" USING btree ("_order");
  CREATE INDEX "home_page_showcase_right_slides_parent_id_idx" ON "home_page_showcase_right_slides" USING btree ("_parent_id");
  CREATE INDEX "home_page_showcase_right_slides_image_idx" ON "home_page_showcase_right_slides" USING btree ("image_id");
  CREATE INDEX "home_page_gift_cards_items_order_idx" ON "home_page_gift_cards_items" USING btree ("_order");
  CREATE INDEX "home_page_gift_cards_items_parent_id_idx" ON "home_page_gift_cards_items" USING btree ("_parent_id");
  CREATE INDEX "home_page_gift_cards_items_image_idx" ON "home_page_gift_cards_items" USING btree ("image_id");
  ALTER TABLE "home_page" ADD CONSTRAINT "home_page_showcase_left_image_id_media_id_fk" FOREIGN KEY ("showcase_left_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home_page" ADD CONSTRAINT "home_page_promo_band_image_id_media_id_fk" FOREIGN KEY ("promo_band_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "home_page_showcase_left_showcase_left_image_idx" ON "home_page" USING btree ("showcase_left_image_id");
  CREATE INDEX "home_page_promo_band_promo_band_image_idx" ON "home_page" USING btree ("promo_band_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "products_features" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_products_v_version_features" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home_page_showcase_right_slides" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home_page_gift_cards_items" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "products_features" CASCADE;
  DROP TABLE "_products_v_version_features" CASCADE;
  DROP TABLE "home_page_showcase_right_slides" CASCADE;
  DROP TABLE "home_page_gift_cards_items" CASCADE;
  ALTER TABLE "home_page" DROP CONSTRAINT "home_page_showcase_left_image_id_media_id_fk";
  
  ALTER TABLE "home_page" DROP CONSTRAINT "home_page_promo_band_image_id_media_id_fk";
  
  DROP INDEX "home_page_showcase_left_showcase_left_image_idx";
  DROP INDEX "home_page_promo_band_promo_band_image_idx";
  ALTER TABLE "shop_settings" ALTER COLUMN "delivery_estimate" SET DEFAULT '1 do 3 radna dana';
  ALTER TABLE "header" DROP COLUMN "banner_text";
  ALTER TABLE "header" DROP COLUMN "menu_newsletter_text";
  ALTER TABLE "header" DROP COLUMN "menu_newsletter_note";
  ALTER TABLE "home_page" DROP COLUMN "hero_show_text";
  ALTER TABLE "home_page" DROP COLUMN "hero_band_color";
  ALTER TABLE "home_page" DROP COLUMN "hero_link";
  ALTER TABLE "home_page" DROP COLUMN "showcase_enabled";
  ALTER TABLE "home_page" DROP COLUMN "showcase_left_image_id";
  ALTER TABLE "home_page" DROP COLUMN "showcase_left_title";
  ALTER TABLE "home_page" DROP COLUMN "showcase_left_text";
  ALTER TABLE "home_page" DROP COLUMN "showcase_left_link";
  ALTER TABLE "home_page" DROP COLUMN "showcase_right_interval";
  ALTER TABLE "home_page" DROP COLUMN "showcase_right_title";
  ALTER TABLE "home_page" DROP COLUMN "showcase_right_text";
  ALTER TABLE "home_page" DROP COLUMN "showcase_right_link";
  ALTER TABLE "home_page" DROP COLUMN "gift_cards_enabled";
  ALTER TABLE "home_page" DROP COLUMN "gift_cards_heading";
  ALTER TABLE "home_page" DROP COLUMN "promo_band_enabled";
  ALTER TABLE "home_page" DROP COLUMN "promo_band_image_id";
  ALTER TABLE "home_page" DROP COLUMN "promo_band_title";
  ALTER TABLE "home_page" DROP COLUMN "promo_band_text";
  ALTER TABLE "home_page" DROP COLUMN "promo_band_cta_label";
  ALTER TABLE "home_page" DROP COLUMN "promo_band_cta_link";
  ALTER TABLE "home_page" DROP COLUMN "promo_band_color";
  ALTER TABLE "home_page" DROP COLUMN "cta_banner_band_color";
  ALTER TABLE "shop_settings" DROP COLUMN "tiktok";`)
}
