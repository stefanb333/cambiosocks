import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "newsletter_popup" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"enabled" boolean DEFAULT true,
  	"image_id" integer,
  	"panel_color" varchar,
  	"delay_seconds" numeric DEFAULT 8,
  	"repeat_after_days" numeric DEFAULT 7,
  	"code" varchar DEFAULT 'CMB10%',
  	"heading" varchar DEFAULT 'Hoćeš 10% popusta?',
  	"text" varchar DEFAULT 'Prijavi se na Cambio novosti i uzmi 10% popusta na prvu porudžbinu.',
  	"button_label" varchar DEFAULT 'Želim popust',
  	"form_heading" varchar DEFAULT 'Još samo malo',
  	"form_text" varchar DEFAULT 'Upiši ime, prezime i e-mail adresu, a kod za popust dobijaš odmah.',
  	"first_name_label" varchar DEFAULT 'Ime',
  	"last_name_label" varchar DEFAULT 'Prezime',
  	"email_label" varchar DEFAULT 'E-mail adresa',
  	"submit_label" varchar DEFAULT 'Pošalji',
  	"consent_text" varchar DEFAULT 'Prijavom pristaješ da ti šaljemo Cambio novosti i ponude. Odjaviti se možeš u bilo kom trenutku.',
  	"success_heading" varchar DEFAULT 'Tvoj kod za popust',
  	"success_text" varchar DEFAULT 'Unesi kod u korpi pri plaćanju i dobijaš 10% popusta na prvu porudžbinu.',
  	"copy_label" varchar DEFAULT 'Kopiraj kod',
  	"close_label" varchar DEFAULT 'Nastavi kupovinu',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "subscribers" ADD COLUMN "first_name" varchar;
  ALTER TABLE "subscribers" ADD COLUMN "last_name" varchar;
  ALTER TABLE "newsletter_popup" ADD CONSTRAINT "newsletter_popup_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "newsletter_popup_image_idx" ON "newsletter_popup" USING btree ("image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "newsletter_popup" CASCADE;
  ALTER TABLE "subscribers" DROP COLUMN "first_name";
  ALTER TABLE "subscribers" DROP COLUMN "last_name";`)
}
