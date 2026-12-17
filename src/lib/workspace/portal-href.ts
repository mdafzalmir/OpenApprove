import { monthKey } from '@/lib/dates'

/** URL param that opens one item on a client tab (an approval card or a calendar post). */
export const OPEN_PARAM = 'open'

/**
 * Client link to a post: creatives waiting for approval open on Approvals, everything else
 * opens on the Calendar month it belongs to.
 */
export function portalPostHref(post: { id: number; date: string; status: string }): string {
  if (post.status === 'In review') return `/workspace/approvals?${OPEN_PARAM}=${post.id}`
  const params = new URLSearchParams({ [OPEN_PARAM]: String(post.id) })
  if (/^\d{4}-\d{2}-\d{2}$/.test(post.date)) params.set('month', monthKey(post.date))
  return `/workspace/calendar?${params.toString()}`
}
