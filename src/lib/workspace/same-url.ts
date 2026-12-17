import type { MouseEvent } from 'react'

/**
 * Click handler for navigation links: when the link points at the page already open
 * (same path and same query), cancel the navigation so the server is not asked again.
 * Modifier clicks (new tab, etc.) are left alone.
 */
export function stayIfSameUrl(event: MouseEvent<HTMLAnchorElement>, href: string): void {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  const target = new URL(href, window.location.href)
  const here = new URL(window.location.href)
  const sameQuery = target.searchParams.toString() === here.searchParams.toString()
  if (target.pathname === here.pathname && sameQuery) event.preventDefault()
}
