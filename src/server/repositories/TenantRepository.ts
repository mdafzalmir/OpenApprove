import type { Where } from 'payload'

import { relId } from '@/payload/access'
import { NotFoundError } from '@/server/errors'
import type { RequestContext } from '@/server/modules/context'

/**
 * Base class for repositories of client-owned data (steering 03, rule 5).
 *
 * Client users are always forced to their own client, whatever id they ask for.
 * Staff may narrow to a client or see everything.
 */
export abstract class TenantRepository {
  constructor(protected readonly ctx: RequestContext) {}

  /** The client id a query must be limited to, or null for "all clients" (staff only). */
  protected effectiveClientId(requested?: number | null): number | null {
    if (this.ctx.role === 'client') return this.ctx.clientId
    return requested ?? null
  }

  /** Adds the tenant constraint to `where`. */
  protected scope(where: Where = {}, requestedClientId?: number | null, field = 'client'): Where {
    const clientId = this.effectiveClientId(requestedClientId)
    if (clientId === null) return where
    const tenant: Where = { [field]: { equals: clientId } }
    return Object.keys(where).length === 0 ? tenant : { and: [where, tenant] }
  }

  /**
   * Ensures a loaded document belongs to the caller's tenant.
   * @throws NotFoundError (not Forbidden) so ids outside the tenant look like missing ids
   */
  protected assertInScope(clientValue: unknown): void {
    if (this.ctx.role === 'staff') return
    if (relId(clientValue) !== this.ctx.clientId) throw new NotFoundError()
  }

  /**
   * Rejects a client id outside the caller's tenant (client users may only use their own).
   * @throws NotFoundError
   */
  protected assertClientInScope(clientId: number): void {
    if (this.ctx.role === 'client' && clientId !== this.ctx.clientId) throw new NotFoundError()
  }

  /** Common Local API options: we have already scoped, so skip Payload access but keep the actor. */
  protected get localOptions() {
    return { overrideAccess: true as const, user: this.ctx.user }
  }
}
