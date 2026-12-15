'use client'

import { useEffect, useState } from 'react'

import { TIMING } from '@/lib/constants/timing'

/**
 * Returns `value` after it has stopped changing for `delayMs`.
 * Use for search boxes and filters so the list does not re-filter on every keystroke.
 */
export function useDebouncedValue<T>(value: T, delayMs: number = TIMING.searchDebounceMs): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])

  return debounced
}
