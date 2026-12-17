'use client'

import { useCallback, useState, useTransition } from 'react'
import { toast } from 'sonner'

import { TIMING } from '@/lib/constants/timing'
import type { ActionResult } from '@/server/action-result'

import { useThrottle } from './use-throttle'

/**
 * One-click actions (Mark done, Mark Published, Reset password...): throttled (1500ms),
 * with a pending flag per key so only the clicked button shows a spinner, and a toast result.
 */
export function useQuickAction() {
  const [pendingKey, setPendingKey] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  const throttled = useThrottle((key: string, task: () => Promise<void>) => {
    setPendingKey(key)
    startTransition(async () => {
      try {
        await task()
      } finally {
        setPendingKey(null)
      }
    })
  }, TIMING.actionThrottleMs)

  const run = useCallback(
    <T>(
      key: string,
      action: () => Promise<ActionResult<T>>,
      success?: string | ((data: T) => void),
    ) => {
      throttled(key, async () => {
        const result = await action()
        if (!result.ok) {
          toast.error(result.error.message)
          return
        }
        if (typeof success === 'string') toast.success(success)
        else success?.(result.data)
      })
    },
    [throttled],
  )

  return { run, isPending: (key: string) => pendingKey === key }
}
