'use client'

import { useEffect, useMemo, useRef } from 'react'

import { TIMING } from '@/lib/constants/timing'
import type { Throttled } from '@/lib/resilience/throttle'

/** Read only inside the returned handler (never during render). */
const clock = () => Date.now()

/**
 * Stable leading-edge throttle for click handlers (Approve, Mark Published, Sync Meta...).
 * Extra clicks inside `waitMs` are ignored, preventing duplicate submissions.
 * Same semantics as `throttle()` in lib/resilience.
 */
export function useThrottle<A extends unknown[], R>(
  callback: (...args: A) => R,
  waitMs: number = TIMING.actionThrottleMs,
): Throttled<A, R> {
  const callbackRef = useRef(callback)
  const lastRef = useRef(Number.NEGATIVE_INFINITY)

  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  return useMemo(() => {
    const fn = ((...args: A) => {
      const t = clock()
      if (t - lastRef.current < waitMs) return undefined
      lastRef.current = t
      return callbackRef.current(...args)
    }) as Throttled<A, R>
    fn.reset = () => {
      lastRef.current = Number.NEGATIVE_INFINITY
    }
    return fn
  }, [waitMs])
}
