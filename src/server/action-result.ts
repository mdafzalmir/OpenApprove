import { unstable_rethrow } from 'next/navigation'
import { z } from 'zod'

import { isAppError, type ErrorCode } from './errors'

/** Standard return value of every Server Action (steering 03, rule 2). */
export type ActionResult<T = null> =
  | { ok: true; data: T }
  | {
      ok: false
      error: { code: ErrorCode; message: string; fieldErrors?: Record<string, string[]> }
    }

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data })

/** Maps any thrown value to a safe ActionResult. Unknown errors are logged, never shown. */
export function toActionError(error: unknown): Extract<ActionResult<never>, { ok: false }> {
  if (isAppError(error)) {
    return {
      ok: false,
      error: { code: error.code, message: error.message, fieldErrors: error.fieldErrors },
    }
  }
  if (error instanceof z.ZodError) {
    const { fieldErrors } = z.flattenError(error)
    return {
      ok: false,
      error: {
        code: 'VALIDATION',
        message: 'Please check the highlighted fields.',
        fieldErrors: fieldErrors as Record<string, string[]>,
      },
    }
  }
  console.error('[action] unexpected error', error)
  return {
    ok: false,
    error: { code: 'INTERNAL', message: 'Something went wrong. Please try again.' },
  }
}

/**
 * Runs controller logic and converts errors to an ActionResult.
 * Next.js control-flow errors (redirect, notFound) are re-thrown untouched.
 */
export async function runAction<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return ok(await fn())
  } catch (error) {
    unstable_rethrow(error)
    return toActionError(error)
  }
}
