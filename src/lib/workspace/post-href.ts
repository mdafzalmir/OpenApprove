import { monthKey } from '@/lib/dates'

/** Tabs that open a post on its own page. */
export type PostOrigin = 'calendar' | 'approvals'

/**
 * Link to a post's page, nested under the tab it was opened from (so the sidebar keeps that
 * tab active). `view` remembers which calendar view to return to.
 */
export function postHref(
  origin: PostOrigin,
  post: { id: number; clientId: number | null },
  view?: 'month' | 'day',
): string {
  const params = new URLSearchParams()
  if (post.clientId !== null) params.set('client', String(post.clientId))
  if (view) params.set('view', view)
  return `/workspace/${origin}/${post.id}?${params.toString()}`
}

/** Where the post page's back link goes: the list or calendar day the post came from. */
export function postBackHref(
  origin: PostOrigin,
  post: { clientId: number | null; date: string },
  view: 'month' | 'day' = 'month',
): string {
  const params = new URLSearchParams()
  if (post.clientId !== null) params.set('client', String(post.clientId))
  if (origin === 'calendar' && post.date) {
    params.set('view', view)
    params.set('day', post.date)
    params.set('month', monthKey(post.date))
  }
  return `/workspace/${origin}?${params.toString()}`
}
