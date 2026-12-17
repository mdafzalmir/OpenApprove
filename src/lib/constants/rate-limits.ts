/**
 * Server-side rate limit policies (sliding window). See steering 04.
 * Limits are per server instance because the limiter is in-memory.
 */
export interface RateLimitPolicy {
  /** Max allowed calls inside the window. */
  limit: number
  /** Window length in milliseconds. */
  windowMs: number
}

const MINUTE = 60 * 1000

export const RATE_LIMITS = {
  /** Keyed by ip + email. */
  login: { limit: 5, windowMs: 15 * MINUTE },
  /** Keyed by user id. */
  presign: { limit: 30, windowMs: MINUTE },
  /** Approve, ask for changes, comments. Keyed by user id. */
  feedback: { limit: 10, windowMs: MINUTE },
  /** Keyed by client id. */
  metaSync: { limit: 1, windowMs: 5 * MINUTE },
  /** Setting your own password after a reset. Keyed by user id. */
  passwordChange: { limit: 5, windowMs: 15 * MINUTE },
} as const satisfies Record<string, RateLimitPolicy>

export type RateLimitName = keyof typeof RATE_LIMITS
