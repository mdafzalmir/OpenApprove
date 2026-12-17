'use client'

import { useEffect } from 'react'

import { SESSION_REFRESH_INTERVAL_MS } from '@/lib/constants/app'
import { refreshSessionAction } from '@/server/controllers/auth/auth.actions'

const STORAGE_KEY = 'smm:session-refreshed-at'

/** Slides the 30-day session forward at most once a day while the workspace is open. */
export function SessionKeepAlive() {
  useEffect(() => {
    const last = Number(window.localStorage.getItem(STORAGE_KEY) ?? 0)
    if (Date.now() - last < SESSION_REFRESH_INTERVAL_MS) return
    void refreshSessionAction().then((result) => {
      if (result.ok && result.data.refreshed)
        window.localStorage.setItem(STORAGE_KEY, String(Date.now()))
    })
  }, [])
  return null
}
