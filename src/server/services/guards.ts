import { ForbiddenError } from '@/server/errors'
import type { Actor } from '@/server/modules/context'

/**
 * Services re-check the role even though controllers already do, so a service can never be
 * reused from a client-facing path by mistake.
 * @throws ForbiddenError for client users
 */
export function assertStaff(actor: Actor): void {
  if (actor.role !== 'staff') throw new ForbiddenError()
}

/**
 * For client-portal methods: the caller must be a client user linked to a client.
 * @returns the caller's own client id
 * @throws ForbiddenError for staff (they use the management screens) or unlinked users
 */
export function assertClient(actor: Actor): number {
  if (actor.role !== 'client' || actor.clientId === null) throw new ForbiddenError()
  return actor.clientId
}

/** The client a read is limited to: client users always get their own, staff get what they asked for. */
export function scopedClientId(actor: Actor, requested: number): number {
  return actor.role === 'client' && actor.clientId !== null ? actor.clientId : requested
}
