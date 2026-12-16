import type { AssetRequestStatus } from '@/lib/constants/content'
import type { AssetRequestDTO, PageDTO } from '@/server/dto'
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
      requests: Pick<AssetRequestRepository, 'list' | 'create' | 'update' | 'setStatus' | 'delete'>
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

  remove(id: number): Promise<void> {
    assertStaff(this.actor)
    return this.ports.requests.delete(id)
  }
}
