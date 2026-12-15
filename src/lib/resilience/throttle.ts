export interface Throttled<A extends unknown[], R> {
  /** Runs `fn` if the window is open; otherwise ignores the call and returns `undefined`. */
  (...args: A): R | undefined
  /** Re-opens the window immediately. */
  reset(): void
}

/**
 * Leading-edge throttle: the first call runs, further calls within `waitMs` are dropped.
 * Dropping (not queueing) is deliberate: a double-tapped Approve must not fire twice.
 * @param now injectable clock for tests
 */
export function throttle<A extends unknown[], R>(
  fn: (...args: A) => R,
  waitMs: number,
  now: () => number = Date.now,
): Throttled<A, R> {
  let last = Number.NEGATIVE_INFINITY

  const throttled = ((...args: A) => {
    const t = now()
    if (t - last < waitMs) return undefined
    last = t
    return fn(...args)
  }) as Throttled<A, R>

  throttled.reset = () => {
    last = Number.NEGATIVE_INFINITY
  }

  return throttled
}
