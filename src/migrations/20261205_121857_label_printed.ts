import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" ADD COLUMN "label_printed" boolean DEFAULT false;
  CREATE INDEX "orders_label_printed_idx" ON "orders" USING btree ("label_printed");
  UPDATE "orders" SET "label_printed" = true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "orders_label_printed_idx";
  ALTER TABLE "orders" DROP COLUMN "label_printed";`)
}
