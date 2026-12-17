#!/usr/bin/env node
/**
 * Gets the database ready: `pnpm prestart` (runs by itself before `pnpm start`).
 *
 *   1. .env: created from .env.example if missing; empty PAYLOAD_SECRET and ENCRYPTION_KEY are
 *      filled with fresh random values (existing values are never changed). Skipped on hosts
 *      that pass settings as environment variables (Netlify).
 *   2. Database: applies every migration, so the tables match the code.
 *   3. Demo data: `pnpm seed`. Skipped with --no-seed, when NODE_ENV=production (a live site must
 *      never get the public demo passwords by accident), and after "Remove demo data" in Settings.
 *
 * Safe to run again: each step only does what is still missing.
 */
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const envPath = resolve(root, '.env')
const examplePath = resolve(root, '.env.example')
const args = new Set(process.argv.slice(2))

const say = (msg) => console.log(`\n\x1b[36m▸ ${msg}\x1b[0m`)
const fail = (msg) => {
  console.error(`\n\x1b[31m✖ ${msg}\x1b[0m\n`)
  process.exit(1)
}

/** Value of KEY in a dotenv text, or '' when missing/empty. */
function readVar(text, key) {
  const match = new RegExp(`^${key}=(.*)$`, 'm').exec(text)
  return (match?.[1] ?? '').trim().replace(/^["']|["']$/g, '')
}

/** Sets KEY only when it is missing or empty; returns the new text. */
function fillVar(text, key, value) {
  if (readVar(text, key)) return text
  const line = `${key}=${value}`
  return new RegExp(`^${key}=.*$`, 'm').test(text)
    ? text.replace(new RegExp(`^${key}=.*$`, 'm'), line)
    : `${text.trimEnd()}\n${line}\n`
}

/** Runs a fixed command; stops setup with a readable message when it fails. */
function run(label, command, commandArgs) {
  say(label)
  // Windows needs a shell to find pnpm.cmd; the command is built from fixed strings, never user input.
  const options = { cwd: root, stdio: 'inherit' }
  const result =
    process.platform === 'win32'
      ? spawnSync([command, ...commandArgs].join(' '), { ...options, shell: true })
      : spawnSync(command, commandArgs, options)
  if (result.status !== 0) fail(`"${label}" failed. Fix the error above and run "pnpm prestart" again.`)
}

// 1. Environment ------------------------------------------------------------------------------
// Hosts like Netlify pass settings as real environment variables and have no .env file.
const hosted = !existsSync(envPath) && Boolean(process.env.DATABASE_URL)
let fileEnv = ''
if (!hosted) {
  say('Checking .env')
  if (!existsSync(envPath)) {
    if (!existsSync(examplePath)) fail('.env.example is missing.')
    copyFileSync(examplePath, envPath)
    console.log('  Created .env from .env.example')
  }
  fileEnv = readFileSync(envPath, 'utf8')
  const before = fileEnv
  fileEnv = fillVar(fileEnv, 'PAYLOAD_SECRET', randomBytes(32).toString('hex'))
  fileEnv = fillVar(fileEnv, 'ENCRYPTION_KEY', randomBytes(32).toString('base64'))
  if (fileEnv !== before) {
    writeFileSync(envPath, fileEnv)
    console.log('  Generated the missing secrets (PAYLOAD_SECRET / ENCRYPTION_KEY)')
  }
}

const dbUrl = process.env.DATABASE_URL || readVar(fileEnv, 'DATABASE_URL')
if (!dbUrl || dbUrl.includes('<project-ref>') || dbUrl.includes('<password>')) {
  fail(
    'Set DATABASE_URL (and DATABASE_MIGRATE_URL for Supabase) in .env, then run "pnpm prestart" again.\n' +
      '  Local Postgres example: postgresql://postgres:<password>@127.0.0.1:5432/smm_portal\n' +
      '  Guide: docs/database-setup.md',
  )
}

// 2. Database ---------------------------------------------------------------------------------
// PAYLOAD_MIGRATING=true makes the app use DATABASE_MIGRATE_URL (direct connection) for this step.
run('Updating the database (migrations)', 'pnpm', ['exec', 'cross-env', 'NODE_OPTIONS=--no-deprecation', 'PAYLOAD_MIGRATING=true', 'payload', 'migrate'])

// 3. Demo data --------------------------------------------------------------------------------
if (args.has('--no-seed')) {
  say('Skipping demo data (--no-seed)')
} else if (process.env.NODE_ENV === 'production') {
  say('Skipping demo data on a production server. Run "pnpm seed" yourself if you really want it.')
} else {
  run('Adding demo data (skipped if you removed it in Settings)', 'pnpm', ['seed'])
}

say('Database ready.')
