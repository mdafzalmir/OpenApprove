'use client'

import { useSearchParams } from 'next/navigation'
import { useCallback } from 'react'

/** Search param that opens a "create" dialog, e.g. `?new=post`. Lets the sidebar "+" deep-link. */
export const CREATE_PARAM = 'new'

/**
 * Open state of a create dialog, kept in the URL (`?new=<key>`) so any link can open it.
 * Uses the native History API, which Next.js syncs with `useSearchParams` without a server round trip.
 */
export function useCreateParam(key: string): [boolean, (open: boolean) => void] {
  const searchParams = useSearchParams()
  const open = searchParams.get(CREATE_PARAM) === key

  const setOpen = useCallback(
    (next: boolean) => {
      const url = new URL(window.location.href)
      if (next) url.searchParams.set(CREATE_PARAM, key)
      else url.searchParams.delete(CREATE_PARAM)
      window.history.replaceState(null, '', `${url.pathname}${url.search}`)
    },
    [key],
  )

  return [open, setOpen]
}
