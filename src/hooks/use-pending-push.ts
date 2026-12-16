'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useState, useTransition } from 'react'

/**
 * `router.push` that remembers which item started the navigation, so that item can show a
 * spinner until the next page is ready (rows, calendar chips, cards).
 */
export function usePendingPush() {
  const router = useRouter()
  const [pendingKey, setPendingKey] = useState<string | number | null>(null)
  const [isPending, startTransition] = useTransition()

  const push = useCallback(
    (href: string, key: string | number) => {
      setPendingKey(key)
      startTransition(() => router.push(href))
    },
    [router],
  )

  return { push, isBusy: (key: string | number) => isPending && pendingKey === key, isPending }
}
