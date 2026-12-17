/**
 * Empties every table: `pnpm db:clean` (add `--yes` to skip the question).
 *
 * Every row in every table is deleted and ids start again at 1. The tables themselves and the
 * record of applied migrations stay, so the app keeps working: open /admin to create the first
 * account again, or run `pnpm seed` for the demo data. Files in Cloudflare R2 are NOT deleted.
 *
 * This cannot be undone. It asks you to type DELETE first and refuses to run without a
 * terminal unless `--yes` is given.
 */
import { createInterface } from 'node:readline/promises'

import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import { getPayload } from 'payload'

import { databaseUrl, getEnv } from '../src/lib/env'
import config from '../src/payload.config'

/** Kept so `payload migrate` knows the tables already exist. */
const KEEP = ['payload_migrations']

const log = (msg: string) => console.log(`[db:clean] ${msg}`)

/** "host:port/database" without the password, so you can check it is the right database. */
function describeDatabase(): string {
  try {
    const url = new URL(databaseUrl(getEnv()))
    return `${url.host}${url.pathname}`
  } catch {
    return 'the database in DATABASE_URL'
  }
}

async function confirmed(target: string): Promise<boolean> {
  if (process.argv.includes('--yes')) return true
  if (!process.stdin.isTTY) {
    log('No terminal to ask in. Run "pnpm db:clean --yes" if you are sure.')
    return false
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  try {
    console.log(`\nThis deletes ALL data in ${target}: clients, posts, files list, logins, settings. It cannot be undone.`)
    const answer = await rl.question('Type DELETE to continue: ')
    return answer.trim() === 'DELETE'
  } finally {
    rl.close()
  }
}

async function main(): Promise<void> {
  const target = describeDatabase()
  if (!(await confirmed(target))) {
    log('Nothing was deleted.')
    process.exit(1)
  }

  const payload = await getPayload({ config })
  const db = payload.db as unknown as PostgresAdapter
  const { rows } = await db.drizzle.execute<{ tablename: string }>(
    sql`select tablename from pg_tables where schemaname = current_schema() order by tablename`,
  )
  const tables = rows.map((r) => r.tablename).filter((t) => !KEEP.includes(t))
  if (tables.length === 0) {
    log('No tables found. Run "pnpm prestart" to create them.')
    process.exit(0)
  }

  // One statement, so either every table is emptied or none is. Names are quoted identifiers.
  await db.drizzle.execute(
    sql`truncate table ${sql.join(
      tables.map((t) => sql.identifier(t)),
      sql`, `,
    )} restart identity cascade`,
  )
  log(`Emptied ${tables.length} tables in ${target}.`)
  log('Next: open /admin to create your first account, or run "pnpm seed" for demo data.')
  log('Files already in Cloudflare R2 were not deleted; remove them in the R2 dashboard if needed.')
  process.exit(0)
}

// Top-level await: `payload run` exits as soon as the import resolves.
try {
  await main()
} catch (error) {
  console.error(error)
  process.exit(1)
}
