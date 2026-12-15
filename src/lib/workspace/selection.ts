/**
 * Client switcher selection rules, shared by server pages and client components so both
 * always agree on which client is selected.
 *
 * Precedence: `?client=<id>` → `?client=all` (explicit "All clients") → remembered cookie → none.
 */

/** URL value meaning "All clients". */
export const ALL_CLIENTS = 'all'

/** Parses a positive integer id; anything else is null. */
export function parseClientId(value: string | null | undefined): number | null {
  if (!value || !/^\d{1,10}$/.test(value)) return null
  const id = Number(value)
  return id > 0 ? id : null
}

/**
 * Resolves the selected client id among `knownIds`.
 * @returns the id, or null for "All clients"
 */
export function resolveSelectedClientId(
  knownIds: readonly number[],
  requested: string | null | undefined,
  remembered: string | null | undefined,
): number | null {
  if (requested === ALL_CLIENTS) return null
  const fromUrl = parseClientId(requested)
  if (fromUrl !== null) return knownIds.includes(fromUrl) ? fromUrl : null
  const fromCookie = parseClientId(remembered)
  return fromCookie !== null && knownIds.includes(fromCookie) ? fromCookie : null
}
