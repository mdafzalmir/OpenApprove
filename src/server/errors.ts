/**
 * Typed application errors. Services throw these; controllers map them to ActionResult
 * (steering 03, rule 9). Messages are written for end users.
 */

export type ErrorCode =
  | 'VALIDATION'
  | 'UNAUTHENTICATED'
  | 'INVALID_CREDENTIALS'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'UNAVAILABLE'
  | 'INTERNAL'

export class AppError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly status: number,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message)
    this.name = new.target.name
  }
}

export class ValidationError extends AppError {
  constructor(
    message = 'Please check the highlighted fields.',
    fieldErrors?: Record<string, string[]>,
  ) {
    super('VALIDATION', message, 400, fieldErrors)
  }
}

export class UnauthenticatedError extends AppError {
  constructor(message = 'Please log in to continue.') {
    super('UNAUTHENTICATED', message, 401)
  }
}

export class InvalidCredentialsError extends AppError {
  constructor(message = 'Email or password is incorrect.') {
    super('INVALID_CREDENTIALS', message, 401)
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "You don't have access to do that.") {
    super('FORBIDDEN', message, 403)
  }
}

/** Also used for out-of-tenant ids, so existence is never leaked. */
export class NotFoundError extends AppError {
  constructor(message = "We couldn't find that. It may have been removed.") {
    super('NOT_FOUND', message, 404)
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super('CONFLICT', message, 409)
  }
}

export class RateLimitError extends AppError {
  constructor(readonly retryAfterMs: number) {
    const minutes = Math.max(1, Math.ceil(retryAfterMs / 60_000))
    const wait = retryAfterMs < 60_000 ? 'a moment' : `${minutes} minute${minutes === 1 ? '' : 's'}`
    super('RATE_LIMITED', `Too many attempts. Please try again in ${wait}.`, 429)
  }
}

export class UnavailableError extends AppError {
  constructor(message: string) {
    super('UNAVAILABLE', message, 503)
  }
}

export const isAppError = (error: unknown): error is AppError => error instanceof AppError
