#!/usr/bin/env node
/**
 * One command from clone to running app: `pnpm quickstart`
 *
 *   1. .env: created from .env.example if missing; empty PAYLOAD_SECRET and ENCRYPTION_KEY are
 *      filled with fresh random values (existing values are never changed).
 *   2. Database: applies every migration (`pnpm migrate`).
 *   3. Demo data: `pnpm seed` (skipped after "Remove demo data" in Settings; skip with --no-seed).
 *   4. Starts the dev server (`pnpm dev`; use --no-start to stop after step 3).
 *
 * Safe to run again: each step only does what is still missing.
 */
import { spawn, spawnSync } from 'node:child_process'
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
  return new RegExp(`^${key}=.*$`, 'm').test(text) ? text.replace(new RegExp(`^${key}=.*$`, 'm'), line) : `${text.trimEnd()}\n${line}\n`
}

function run(label, script, extra = []) {
  say(label)
  // shell: true lets Windows find pnpm.cmd; arguments are fixed strings, never user input.
  const result = spawnSync('pnpm', [script, ...extra], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' })
  if (result.status !== 0) fail(`"pnpm ${script}" failed. Fix the error above and run "pnpm quickstart" again.`)
}

// 1. Environment ------------------------------------------------------------------------------
say('Checking .env')
if (!existsSync(envPath)) {
  if (!existsSync(examplePath)) fail('.env.example is missing.')
  copyFileSync(examplePath, envPath)
  console.log('  Created .env from .env.example')
}
let env = readFileSync(envPath, 'utf8')
const before = env
env = fillVar(env, 'PAYLOAD_SECRET', randomBytes(32).toString('hex'))
env = fillVar(env, 'ENCRYPTION_KEY', randomBytes(32).toString('base64'))
if (env !== before) {
  writeFileSync(envPath, env)
  console.log('  Generated the missing secrets (PAYLOAD_SECRET / ENCRYPTION_KEY)')
}

const dbUrl = readVar(env, 'DATABASE_URL')
if (!dbUrl || dbUrl.includes('<project-ref>') || dbUrl.includes('<password>')) {
  fail(
    'Set DATABASE_URL (and DATABASE_MIGRATE_URL for Supabase) in .env, then run "pnpm quickstart" again.\n' +
      '  Local Postgres example: postgresql://postgres:<password>@127.0.0.1:5432/smm_portal\n' +
      '  Guide: docs/database-setup.md',
  )
}
console.log('  .env looks good')

// 2–3. Database and demo data -----------------------------------------------------------------
run('Updating the database (migrations)', 'migrate')
if (!args.has('--no-seed')) run('Adding demo data (skipped if you removed it in Settings)', 'seed')

// 4. Server -----------------------------------------------------------------------------------
if (args.has('--no-start')) {
  say('Ready. Start the app with "pnpm dev".')
  process.exit(0)
}
const site = readVar(env, 'NEXT_PUBLIC_SITE_URL') || 'http://localhost:3000'
say(`Starting the app on ${site}  (log in at ${site}/login, press Ctrl+C to stop)`)
const dev = spawn('pnpm', ['dev'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' })
dev.on('exit', (code) => process.exit(code ?? 0))
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => dev.kill(signal))
