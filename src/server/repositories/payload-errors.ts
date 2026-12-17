import 'server-only'

import { APIError, ValidationError as PayloadValidationError } from 'payload'

import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
  isAppError,
} from '@/server/errors'

/** Postgres error code of `error` or any error in its `cause` chain (drizzle wraps driver errors). */
function pgCode(error: unknown): string | null {
  let current: unknown = error
  for (let depth = 0; current && typeof current === 'object' && depth < 5; depth++) {
    const code = (current as { code?: unknown }).code
    if (typeof code === 'string' && /^\d{5}$/.test(code)) return code
    current = (current as { cause?: unknown }).cause
  }
  return null
}

/**
 * Converts Payload / database errors into typed app errors so controllers can show
 * a human message. Unknown errors are returned unchanged (and later logged, not shown).
 */
export function translatePayloadError(error: unknown): unknown {
  if (isAppError(error)) return error

  if (error instanceof PayloadValidationError) {
    const fieldErrors: Record<string, string[]> = {}
    for (const e of error.data.errors) {
      const key = e.path.split('.')[0] ?? e.path
      ;(fieldErrors[key] ??= []).push(e.message)
    }
    const first = error.data.errors[0]?.message
    return new ValidationError(first ?? 'Please check the highlighted fields.', fieldErrors)
  }

  if (error instanceof APIError) {
    if (error.status === 404) return new NotFoundError()
    if (error.status === 403) return new ForbiddenError()
    // Hooks throw public 400s with messages written for people (package limits, etc.).
    if (error.status === 400 && error.isPublic) return new ValidationError(error.message)
  }

  const code = pgCode(error)
  if (code === '23505') return new ConflictError('Something with these details already exists.')
  if (code === '23503' || code === '23502') {
    return new ConflictError('This is still linked to other records. Remove those first.')
  }
  return error
}

/**
 * Runs a bulk Payload operation (`delete`/`update` with `where`). Those collect per-document
 * failures instead of throwing, so this turns any failure into an error.
 */
export async function guardBulk(
  fn: () => Promise<{ errors: ReadonlyArray<{ id?: unknown; message?: string }> }>,
): Promise<void> {
  const result = await guardPayload(fn)
  if (result.errors.length > 0) {
    console.error('[repository] bulk operation failed', result.errors)
    throw new ConflictError('Some linked records could not be removed. Please try again.')
  }
}

/** Runs a Payload call and rethrows its errors as app errors. */
export async function guardPayload<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (error) {
    throw translatePayloadError(error)
  }
}
