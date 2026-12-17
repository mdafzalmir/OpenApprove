import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Lets staff choose per asset request whether the client may send one file or several.
 * Additive; existing requests keep accepting several files (the column default).
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "asset_requests" ADD COLUMN "allow_multiple" boolean DEFAULT true;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "asset_requests" DROP COLUMN "allow_multiple";`)
}
