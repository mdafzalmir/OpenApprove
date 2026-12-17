import { APIError, type CollectionAfterChangeHook, type CollectionBeforeChangeHook } from 'payload'

import { encryptSecret, parseEncryptionKey, secretHint } from '@/lib/crypto/secret-box'
import { getEnv } from '@/lib/env'

/**
 * Write-only Meta access token handling for `clients` (steering 04, Secrets).
 *
 * - `metaAccessToken` is an input box only: it is encrypted and cleared before saving.
 * - `metaAccessTokenEncrypted` can never be set through the API; it keeps its old value
 *   unless a new token is typed or `removeMetaToken` is ticked.
 * - The ciphertext is bound to the client id. On create the id is not known yet, so the
 *   token is encrypted in `afterChange` and saved with a follow-up update.
 */

const CONTEXT_KEY = 'pendingMetaToken'
const SKIP_KEY = 'skipMetaTokenHook'

/** Encryption context (AAD) for a client's token. */
export const metaTokenContext = (clientId: number | string) => `clients:${clientId}:metaAccessToken`

function encryptionKey(): Buffer {
  try {
    return parseEncryptionKey(getEnv().ENCRYPTION_KEY)
  } catch (error) {
    throw new APIError(
      `Cannot save the Meta token: ${(error as Error).message}. Set ENCRYPTION_KEY first.`,
      500,
    )
  }
}

export const protectMetaToken: CollectionBeforeChangeHook = ({
  data,
  originalDoc,
  operation,
  req,
}) => {
  if (req.context[SKIP_KEY]) return data

  const typed = typeof data.metaAccessToken === 'string' ? data.metaAccessToken.trim() : ''
  const remove = data.removeMetaToken === true

  // Never trust these from input.
  data.metaAccessToken = null
  data.removeMetaToken = false
  data.metaAccessTokenEncrypted = originalDoc?.metaAccessTokenEncrypted ?? null
  data.metaTokenHint = originalDoc?.metaTokenHint ?? null

  if (remove) {
    data.metaAccessTokenEncrypted = null
    data.metaTokenHint = null
    return data
  }

  if (!typed) return data

  if (operation === 'update' && originalDoc?.id !== undefined) {
    data.metaAccessTokenEncrypted = encryptSecret(
      typed,
      encryptionKey(),
      metaTokenContext(originalDoc.id),
    )
    data.metaTokenHint = secretHint(typed)
  } else {
    encryptionKey() // fail before the record is created if the key is missing
    req.context[CONTEXT_KEY] = typed
  }
  return data
}

export const finishMetaTokenOnCreate: CollectionAfterChangeHook = async ({
  doc,
  operation,
  req,
}) => {
  const typed = req.context[CONTEXT_KEY]
  if (operation !== 'create' || typeof typed !== 'string' || !typed) return doc
  delete req.context[CONTEXT_KEY]

  const encrypted = encryptSecret(typed, encryptionKey(), metaTokenContext(doc.id))
  await req.payload.update({
    collection: 'clients',
    id: doc.id,
    data: { metaAccessTokenEncrypted: encrypted, metaTokenHint: secretHint(typed) },
    req,
    overrideAccess: true,
    context: { [SKIP_KEY]: true },
  })
  // The Local API may merge `context` into the shared request; do not leak the skip flag.
  delete req.context[SKIP_KEY]
  return { ...doc, metaTokenHint: secretHint(typed) }
}
