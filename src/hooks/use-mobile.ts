import * as React from 'react'

import { NAV_BREAKPOINT_PX } from '@/lib/constants/app'

/**
 * True below the app-chrome breakpoint (900px), where the bottom bar replaces the sidebar.
 * Uses `useSyncExternalStore` so it never tears during concurrent rendering.
 */
export function useIsMobile(): boolean {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}

const query = `(max-width: ${NAV_BREAKPOINT_PX - 1}px)`

function subscribe(onChange: () => void): () => void {
  const mql = window.matchMedia(query)
  mql.addEventListener('change', onChange)
  return () => mql.removeEventListener('change', onChange)
}

function getSnapshot(): boolean {
  return window.matchMedia(query).matches
}

function getServerSnapshot(): boolean {
  return false
}
