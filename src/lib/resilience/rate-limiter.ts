import type { RateLimitPolicy } from '@/lib/constants/rate-limits'

export interface RateLimitResult {
  allowed: boolean
  /** Calls left in the current window after this one. */
  remaining: number
  /** When `allowed` is false: how long until the next call would be allowed. */
  retryAfterMs: number
}

/**
 * Rate limiter contract. The in-memory implementation can be swapped for a shared
 * store (Upstash, Postgres) without touching callers.
 */
export interface RateLimiter {
  consume(key: string, policy: RateLimitPolicy): RateLimitResult | Promise<RateLimitResult>
  reset(key: string): void | Promise<void>
}

interface Options {
  /** Injectable clock for tests. */
  now?: () => number
  /** How often stale keys are swept. 0 disables the sweep (tests). */
  sweepIntervalMs?: number
}

/**
 * Sliding-window log limiter kept in process memory.
 *
 * Limitation: each serverless instance has its own memory, so limits are per instance.
 * That is acceptable for a single-agency tool; switch implementations for strict limits.
 */
export class SlidingWindowRateLimiter implements RateLimiter {
  private readonly hits = new Map<string, { stamps: number[]; windowMs: number }>()
  private readonly now: () => number

  constructor(options: Options = {}) {
    this.now = options.now ?? Date.now
    const sweepMs = options.sweepIntervalMs ?? 60_000
    if (sweepMs > 0) {
      const timer = setInterval(() => this.sweep(), sweepMs)
      // Never keep the process alive just for housekeeping.
      timer.unref?.()
    }
  }

  consume(key: string, policy: RateLimitPolicy): RateLimitResult {
    const now = this.now()
    const entry = this.hits.get(key) ?? { stamps: [], windowMs: policy.windowMs }
    entry.windowMs = policy.windowMs
    entry.stamps = entry.stamps.filter((t) => t > now - policy.windowMs)

    if (entry.stamps.length >= policy.limit) {
      const oldest = entry.stamps[0] ?? now
      this.hits.set(key, entry)
      return {
        allowed: false,
        remaining: 0,
        retryAfterMs: Math.max(0, oldest + policy.windowMs - now),
      }
    }

    entry.stamps.push(now)
    this.hits.set(key, entry)
    return { allowed: true, remaining: policy.limit - entry.stamps.length, retryAfterMs: 0 }
  }

  reset(key: string): void {
    this.hits.delete(key)
  }

  /** Removes keys whose newest hit is outside their window. */
  sweep(): void {
    const now = this.now()
    for (const [key, entry] of this.hits) {
      const newest = entry.stamps[entry.stamps.length - 1] ?? 0
      if (newest <= now - entry.windowMs) this.hits.delete(key)
    }
  }

  /** Number of tracked keys (for tests and diagnostics). */
  get size(): number {
    return this.hits.size
  }
}

const globalForLimiter = globalThis as typeof globalThis & { __smmRateLimiter?: RateLimiter }

/** Process-wide limiter, kept on `globalThis` so dev hot reloads do not reset it. */
export function getRateLimiter(): RateLimiter {
  globalForLimiter.__smmRateLimiter ??= new SlidingWindowRateLimiter()
  return globalForLimiter.__smmRateLimiter
}
