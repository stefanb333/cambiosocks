import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" ADD COLUMN "fiscal_number" varchar;
  ALTER TABLE "orders" ADD COLUMN "fiscal_pdf_url" varchar;
  ALTER TABLE "orders" ADD COLUMN "fiscal_error" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" DROP COLUMN "fiscal_number";
  ALTER TABLE "orders" DROP COLUMN "fiscal_pdf_url";
  ALTER TABLE "orders" DROP COLUMN "fiscal_error";`)
}
