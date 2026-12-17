import type { FileSection } from '@/lib/constants/manage'

import { ALL_CLIENTS, parseClientId } from './selection'

/** Staff link to a Files section that keeps the `?client=` selection of an old Requests/Documents link. */
export function filesHref(
  section: FileSection,
  raw: Record<string, string | string[] | undefined>,
): string {
  const value = Array.isArray(raw.client) ? raw.client[0] : raw.client
  const params = new URLSearchParams({ section })
  const id = parseClientId(value)
  if (id !== null) params.set('client', String(id))
  else if (value === ALL_CLIENTS) params.set('client', ALL_CLIENTS)
  return `/workspace/files?${params.toString()}`
}
