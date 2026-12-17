import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

/**
 * Authenticated encryption for secrets stored in the database (Meta access tokens).
 *
 * AES-256-GCM with a random 12-byte IV per value. The `context` string (for example
 * `client:42`) is bound as additional authenticated data, so a ciphertext copied to
 * another row fails to decrypt. Format: `v1.<iv>.<tag>.<ciphertext>` (base64url).
 */

const VERSION = 'v1'
const ALGORITHM = 'aes-256-gcm'
const IV_BYTES = 12
const KEY_BYTES = 32

/**
 * Decodes a base64 key and checks it is exactly 32 bytes.
 * @throws Error when the key is missing or the wrong length
 */
export function parseEncryptionKey(base64Key: string | undefined): Buffer {
  if (!base64Key) throw new Error('ENCRYPTION_KEY is not set')
  const key = Buffer.from(base64Key, 'base64')
  if (key.length !== KEY_BYTES) {
    throw new Error(`ENCRYPTION_KEY must decode to ${KEY_BYTES} bytes (got ${key.length})`)
  }
  return key
}

/** True when `value` looks like an output of {@link encryptSecret}. */
export function isEncryptedSecret(value: unknown): value is string {
  return (
    typeof value === 'string' && value.startsWith(`${VERSION}.`) && value.split('.').length === 4
  )
}

/** Encrypts `plaintext`, binding it to `context`. */
export function encryptSecret(plaintext: string, key: Buffer, context: string): string {
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv(ALGORITHM, key, iv)
  cipher.setAAD(Buffer.from(context, 'utf8'))
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [VERSION, iv, tag, ciphertext]
    .map((p) => (typeof p === 'string' ? p : p.toString('base64url')))
    .join('.')
}

/**
 * Decrypts a value produced by {@link encryptSecret}.
 * @throws Error when the payload is malformed, tampered with, or the key/context is wrong
 */
export function decryptSecret(payload: string, key: Buffer, context: string): string {
  if (!isEncryptedSecret(payload)) throw new Error('Not an encrypted secret')
  const [, ivB64, tagB64, dataB64] = payload.split('.') as [string, string, string, string]
  const decipher = createDecipheriv(ALGORITHM, key, Buffer.from(ivB64, 'base64url'))
  decipher.setAAD(Buffer.from(context, 'utf8'))
  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'))
  return Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64url')),
    decipher.final(),
  ]).toString('utf8')
}

/** Safe hint for UI, e.g. `••••a1b2`. Never reveals more than the last 4 characters. */
export function secretHint(plaintext: string): string {
  const tail = plaintext.length > 8 ? plaintext.slice(-4) : ''
  return `••••${tail}`
}
