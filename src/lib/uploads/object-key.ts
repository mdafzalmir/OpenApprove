import { UPLOAD_PREFIXES, type UploadCollection } from '@/lib/constants/uploads'
import { todayYmd } from '@/lib/dates'

/**
 * R2 object keys for direct uploads (steering 04):
 * `<collection>/<clientId>/<yyyymmdd>-<random12>-<slug>.<ext>`.
 *
 * The random part makes keys unguessable in the public bucket. The client id in the path
 * lets the server check that a finished upload belongs to the tenant that asked for it.
 */

const RANDOM_ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789'
const RANDOM_LENGTH = 12
const SLUG_MAX = 40

export interface ObjectKeyParts {
  collection: UploadCollection
  clientId: number
  /** Stored as the doc's `prefix`, e.g. `media/12`. */
  prefix: string
  /** Stored as the doc's `filename`, e.g. `20261216-k3j…-logo.png`. */
  filename: string
}

/** URL- and filesystem-safe slug of a file's base name. */
export function slugifyFileName(name: string): { slug: string; ext: string } {
  const clean = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  const dot = clean.lastIndexOf('.')
  const base = dot > 0 ? clean.slice(0, dot) : clean
  const rawExt = dot > 0 ? clean.slice(dot + 1) : ''
  const slug =
    base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, SLUG_MAX)
      .replace(/-+$/g, '') || 'file'
  const ext = rawExt
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 8)
  return { slug, ext }
}

function randomToken(random: (max: number) => number): string {
  let out = ''
  for (let i = 0; i < RANDOM_LENGTH; i++) out += RANDOM_ALPHABET[random(RANDOM_ALPHABET.length)]
  return out
}

/** Uniform integer in `[0, max)` from Web Crypto (available in Node and browsers). */
function cryptoRandom(max: number): number {
  const buf = new Uint32Array(1)
  const limit = Math.floor(0x1_0000_0000 / max) * max
  for (;;) {
    crypto.getRandomValues(buf)
    const value = buf[0] ?? 0
    if (value < limit) return value % max
  }
}

/**
 * Builds a fresh object key.
 * @param random injectable for tests; returns an integer in `[0, max)`
 */
export function buildObjectKey(input: {
  collection: UploadCollection
  clientId: number
  fileName: string
  now?: Date
  random?: (max: number) => number
}): ObjectKeyParts & { key: string } {
  const { slug, ext } = slugifyFileName(input.fileName)
  const day = todayYmd(input.now ?? new Date()).replaceAll('-', '')
  const filename = `${day}-${randomToken(input.random ?? cryptoRandom)}-${slug}${ext ? `.${ext}` : ''}`
  const prefix = `${UPLOAD_PREFIXES[input.collection]}/${input.clientId}`
  return {
    collection: input.collection,
    clientId: input.clientId,
    prefix,
    filename,
    key: `${prefix}/${filename}`,
  }
}

const KEY_RE = /^([a-z]+)\/(\d{1,10})\/(\d{8}-[a-z0-9]{12}-[a-z0-9-]{1,40}(?:\.[a-z0-9]{1,8})?)$/

/** Parses a key made by {@link buildObjectKey}; null for anything else (never trust raw keys). */
export function parseObjectKey(key: string): ObjectKeyParts | null {
  const match = KEY_RE.exec(key)
  if (!match) return null
  const [, folder, id, filename] = match as unknown as [string, string, string, string]
  const collection = (Object.keys(UPLOAD_PREFIXES) as UploadCollection[]).find(
    (c) => UPLOAD_PREFIXES[c] === folder,
  )
  const clientId = Number(id)
  if (!collection || clientId <= 0) return null
  return { collection, clientId, prefix: `${folder}/${id}`, filename }
}
