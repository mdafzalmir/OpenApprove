import type { AssetRequestStatus } from '@/lib/constants/content'
import type { AssetRequestDTO, PageDTO } from '@/server/dto'
import { ConflictError } from '@/server/errors'
import type { Actor } from '@/server/modules/context'
import type {
  AssetRequestListQuery,
  AssetRequestRepository,
  AssetRequestWriteInput,
} from '@/server/repositories/AssetRequestRepository'
import type { ClientRepository } from '@/server/repositories/ClientRepository'

import { assertStaff } from './guards'

/** Staff side of asset requests: ask a client for files and mark requests done. */
export class AssetRequestService {
  constructor(
    private readonly ports: {
      requests: Pick<
        AssetRequestRepository,
        'list' | 'get' | 'create' | 'update' | 'setStatus' | 'delete'
      >
      clients: Pick<ClientRepository, 'get'>
    },
    private readonly actor: Actor,
  ) {}

  list(query: AssetRequestListQuery): Promise<PageDTO<AssetRequestDTO>> {
    assertStaff(this.actor)
    return this.ports.requests.list(query)
  }

  async create(input: AssetRequestWriteInput): Promise<void> {
    assertStaff(this.actor)
    await this.ports.clients.get(input.clientId)
    await this.ports.requests.create(input)
  }

  update(id: number, input: AssetRequestWriteInput): Promise<void> {
    assertStaff(this.actor)
    return this.ports.requests.update(id, input)
  }

  setStatus(id: number, status: AssetRequestStatus): Promise<void> {
    assertStaff(this.actor)
    return this.ports.requests.setStatus(id, status)
  }

  /**
   * "I've sent everything" (R7.3): the only transition a client user may make is
   * `Open → Fulfilled` on their own request. Staff can reopen it later.
   * @throws NotFoundError for requests outside the caller's tenant
   * @throws ConflictError when the request is already done
   */
  async markDone(id: number): Promise<void> {
    const request = await this.ports.requests.get(id)
    if (request.status !== 'Open')
      throw new ConflictError('This request is already marked as done.')
    await this.ports.requests.setStatus(id, 'Fulfilled')
  }

  remove(id: number): Promise<void> {
    assertStaff(this.actor)
    return this.ports.requests.delete(id)
  }
}
