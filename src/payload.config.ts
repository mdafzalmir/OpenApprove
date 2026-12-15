import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'

import { collections } from '@/collections'
import { Settings } from '@/globals/Settings'
import { APP_NAME } from '@/lib/constants/app'
import { UPLOAD_MAX_BYTES, UPLOAD_PREFIXES } from '@/lib/constants/uploads'
import { databaseUrl, getEnv, isR2Configured, r2Endpoint } from '@/lib/env'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const env = getEnv()
const r2Enabled = isR2Configured(env)
const publicUrl = (env.R2_PUBLIC_URL ?? '').replace(/\/$/, '')

/** Public R2 URL for an object (decision 20: public bucket with unguessable keys). */
const r2FileUrl = ({ filename: name, prefix }: { filename: string; prefix?: string }) =>
  `${publicUrl}/${prefix ? `${prefix}/` : ''}${name}`

export default buildConfig({
  serverURL: env.NEXT_PUBLIC_SITE_URL,
  secret: env.PAYLOAD_SECRET,
  telemetry: false,
  admin: {
    user: 'users',
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ` · ${APP_NAME} admin` },
  },
  collections,
  globals: [Settings],
  editor: lexicalEditor(),
  // Only the REST API and Local API are used; GraphQL is off to reduce attack surface.
  graphQL: { disable: true },
  cors: [env.NEXT_PUBLIC_SITE_URL],
  csrf: [env.NEXT_PUBLIC_SITE_URL],
  upload: {
    limits: { fileSize: UPLOAD_MAX_BYTES },
  },
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      // Runtime: Supabase transaction pooler (:6543). Migrations/seed: direct URL (see lib/env).
      connectionString: databaseUrl(env),
      max: env.DATABASE_POOL_MAX,
    },
    // Schema changes always go through committed migrations, in dev and prod alike.
    push: false,
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  plugins: [
    s3Storage({
      enabled: r2Enabled,
      // Keep the same columns whether or not R2 is configured locally.
      alwaysInsertFields: true,
      // /admin uploads go browser -> R2 directly (bypasses serverless body limits).
      clientUploads: true,
      bucket: env.R2_BUCKET ?? '',
      collections: {
        media: {
          prefix: UPLOAD_PREFIXES.media,
          disablePayloadAccessControl: true,
          generateFileURL: r2FileUrl,
        },
        documents: {
          prefix: UPLOAD_PREFIXES.documents,
          disablePayloadAccessControl: true,
          generateFileURL: r2FileUrl,
        },
      },
      config: {
        region: 'auto',
        endpoint: r2Enabled ? r2Endpoint(env) : undefined,
        forcePathStyle: true,
        credentials: {
          accessKeyId: env.R2_ACCESS_KEY_ID ?? '',
          secretAccessKey: env.R2_SECRET_ACCESS_KEY ?? '',
        },
      },
    }),
  ],
})
