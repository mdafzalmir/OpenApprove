import 'server-only'

import { headers } from 'next/headers'

import { RATE_LIMITS, type RateLimitName } from '@/lib/constants/rate-limits'
import { getRateLimiter } from '@/lib/resilience/rate-limiter'
import { RateLimitError } from '@/server/errors'

/**
 * Consumes one call from a named policy (steering 04).
 * @throws RateLimitError when the limit is exceeded
 */
export async function enforceRateLimit(name: RateLimitName, key: string): Promise<void> {
  const result = await getRateLimiter().consume(`${name}:${key}`, RATE_LIMITS[name])
  if (!result.allowed) throw new RateLimitError(result.retryAfterMs)
}

/** Clears a policy for a key (e.g. after a successful login). */
export async function resetRateLimit(name: RateLimitName, key: string): Promise<void> {
  await getRateLimiter().reset(`${name}:${key}`)
}

/** Best-effort client IP (Netlify, then standard proxy headers). Used only as a rate-limit key. */
export async function clientIp(): Promise<string> {
  const h = await headers()
  const ip =
    h.get('x-nf-client-connection-ip') ??
    h.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    h.get('x-real-ip') ??
    'unknown'
  return ip.slice(0, 64)
}
