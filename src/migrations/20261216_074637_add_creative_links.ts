import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/** Creative links on posts (Drive, YouTube, Instagram...). Additive: no existing data changes. */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "posts_creative_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"url" varchar NOT NULL,
  	"label" varchar
  );

  ALTER TABLE "posts_creative_links" ADD CONSTRAINT "posts_creative_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "posts_creative_links_order_idx" ON "posts_creative_links" USING btree ("_order");
  CREATE INDEX "posts_creative_links_parent_id_idx" ON "posts_creative_links" USING btree ("_parent_id");

  -- Decision 8: every table has RLS on with no policies (see 20261215_190000_enable_rls).
  ALTER TABLE "posts_creative_links" ENABLE ROW LEVEL SECURITY;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "posts_creative_links" CASCADE;`)
}
