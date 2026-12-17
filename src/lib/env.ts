import { z } from 'zod'

/**
 * Server environment, validated once with zod. Import `getEnv()` only from server code.
 * Optional groups (R2, Meta) are allowed to be absent so the app still runs locally.
 */

const bool = z
  .enum(['true', 'false', '1', '0', ''])
  .optional()
  .transform((v) => v === 'true' || v === '1')

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL is required (Supabase transaction pooler, port 6543)'),
  DATABASE_MIGRATE_URL: z.string().optional(),
  DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(50).default(5),
  PAYLOAD_SECRET: z.string().min(32, 'PAYLOAD_SECRET must be at least 32 characters'),
  NEXT_PUBLIC_SITE_URL: z.url().default('http://localhost:3000'),
  ENCRYPTION_KEY: z.string().optional(),
  R2_ACCOUNT_ID: z.string().optional(),
  R2_BUCKET: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_PUBLIC_URL: z.url().optional(),
  META_GRAPH_VERSION: z
    .string()
    .regex(/^v\d+\.\d+$/, 'META_GRAPH_VERSION looks like v27.0')
    .default('v27.0'),
  DEMO_MODE: bool,
  PAYLOAD_MIGRATING: bool,
})

export type ServerEnv = z.infer<typeof schema>

let cached: ServerEnv | undefined

/**
 * Parsed server environment.
 * @throws Error listing every invalid variable, so misconfiguration fails fast and readably
 */
export function getEnv(): ServerEnv {
  if (cached) return cached
  const result = schema.safeParse(process.env)
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`)
    throw new Error(`Invalid environment variables:\n${lines.join('\n')}\nSee .env.example.`)
  }
  cached = result.data
  return cached
}

/** True when every R2 variable is present. */
export function isR2Configured(env: ServerEnv = getEnv()): boolean {
  return Boolean(
    env.R2_ACCOUNT_ID &&
    env.R2_BUCKET &&
    env.R2_ACCESS_KEY_ID &&
    env.R2_SECRET_ACCESS_KEY &&
    env.R2_PUBLIC_URL,
  )
}

/** Cloudflare R2 S3-compatible endpoint for the account. */
export function r2Endpoint(env: ServerEnv = getEnv()): string {
  return `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`
}

/** Connection string for the current process: direct URL for migrations/seed, pooler otherwise. */
export function databaseUrl(env: ServerEnv = getEnv()): string {
  return env.PAYLOAD_MIGRATING && env.DATABASE_MIGRATE_URL
    ? env.DATABASE_MIGRATE_URL
    : env.DATABASE_URL
}
