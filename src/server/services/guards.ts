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
