import 'server-only'

import type { Client } from '@/payload-types'
import type { ClientOptionDTO } from '@/server/dto'
import { NotFoundError } from '@/server/errors'

import { TenantRepository } from './TenantRepository'

const toOption = (c: Pick<Client, 'id' | 'name' | 'business' | 'status'>): ClientOptionDTO => ({
  id: c.id,
  name: c.name,
  business: c.business ?? null,
  status: c.status,
})

/** Clients, scoped by `id` (a client user can only see their own record). */
export class ClientRepository extends TenantRepository {
  /** Every client visible to the caller, sorted by name, for the client switcher. */
  async listOptions(): Promise<ClientOptionDTO[]> {
    const { docs } = await this.ctx.payload.find({
      collection: 'clients',
      where: this.scope({}, undefined, 'id'),
      sort: 'name',
      limit: 500,
      depth: 0,
      pagination: false,
      select: { name: true, business: true, status: true },
      ...this.localOptions,
    })
    return docs.map(toOption)
  }

  /**
   * One client the caller may see.
   * @throws NotFoundError when it does not exist or is outside the caller's tenant
   */
  async getOption(id: number): Promise<ClientOptionDTO> {
    if (this.ctx.role === 'client' && id !== this.ctx.clientId) throw new NotFoundError()
    const doc = await this.ctx.payload
      .findByID({
        collection: 'clients',
        id,
        depth: 0,
        select: { name: true, business: true, status: true },
        ...this.localOptions,
      })
      .catch(() => null)
    if (!doc) throw new NotFoundError()
    return toOption(doc)
  }
}
