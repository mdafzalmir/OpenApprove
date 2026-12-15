import { describe, expect, it } from 'vitest'

import { SlidingWindowRateLimiter } from './rate-limiter'

function setup() {
  let now = 1_000_000
  const limiter = new SlidingWindowRateLimiter({ now: () => now, sweepIntervalMs: 0 })
  return { limiter, advance: (ms: number) => (now += ms) }
}

const policy = { limit: 3, windowMs: 1000 }

describe('SlidingWindowRateLimiter', () => {
  it('allows up to the limit then blocks', () => {
    const { limiter } = setup()
    expect(limiter.consume('k', policy)).toMatchObject({ allowed: true, remaining: 2 })
    limiter.consume('k', policy)
    expect(limiter.consume('k', policy)).toMatchObject({ allowed: true, remaining: 0 })
    const blocked = limiter.consume('k', policy)
    expect(blocked.allowed).toBe(false)
    expect(blocked.retryAfterMs).toBe(1000)
  })

  it('slides the window instead of resetting it all at once', () => {
    const { limiter, advance } = setup()
    limiter.consume('k', policy) // t=0
    advance(500)
    limiter.consume('k', policy) // t=500
    limiter.consume('k', policy) // t=500
    advance(501) // first hit expired, two remain
    expect(limiter.consume('k', policy).allowed).toBe(true)
    expect(limiter.consume('k', policy).allowed).toBe(false)
  })

  it('keeps keys independent and supports reset', () => {
    const { limiter } = setup()
    for (let i = 0; i < 3; i++) limiter.consume('a', policy)
    expect(limiter.consume('a', policy).allowed).toBe(false)
    expect(limiter.consume('b', policy).allowed).toBe(true)
    limiter.reset('a')
    expect(limiter.consume('a', policy).allowed).toBe(true)
  })

  it('sweeps stale keys', () => {
    const { limiter, advance } = setup()
    limiter.consume('a', policy)
    advance(2000)
    limiter.sweep()
    expect(limiter.size).toBe(0)
  })
})
