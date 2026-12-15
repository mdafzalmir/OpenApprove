'use client'

import { useEffect, useMemo, useRef } from 'react'

import type { Debounced } from '@/lib/resilience/debounce'

/**
 * Stable debounced version of `callback` (always calls the latest callback).
 * Same semantics as `debounce()` in lib/resilience, written with refs so React never
 * reads them during render. Pending calls are flushed on unmount so drafts are never lost.
 */
export function useDebouncedCallback<A extends unknown[]>(
  callback: (...args: A) => void,
  delayMs: number,
): Debounced<A> {
  const callbackRef = useRef(callback)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const argsRef = useRef<A | undefined>(undefined)

  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  const debounced = useMemo(() => {
    const run = () => {
      timerRef.current = undefined
      const args = argsRef.current
      argsRef.current = undefined
      if (args) callbackRef.current(...args)
    }
    const fn = ((...args: A) => {
      argsRef.current = args
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(run, delayMs)
    }) as Debounced<A>
    fn.cancel = () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = undefined
      argsRef.current = undefined
    }
    fn.flush = () => {
      if (!timerRef.current) return
      clearTimeout(timerRef.current)
      run()
    }
    fn.pending = () => timerRef.current !== undefined
    return fn
  }, [delayMs])

  useEffect(() => () => debounced.flush(), [debounced])

  return debounced
}
