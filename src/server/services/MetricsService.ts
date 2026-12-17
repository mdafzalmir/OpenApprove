import type { MetricsDTO, PageDTO } from '@/server/dto'
import { ConflictError } from '@/server/errors'
import type { Actor } from '@/server/modules/context'
import type { ClientRepository } from '@/server/repositories/ClientRepository'
import type {
  MetricsWriteInput,
  MonthlyMetricsRepository,
} from '@/server/repositories/MonthlyMetricsRepository'

import { assertStaff } from './guards'

/** Manual monthly metrics (Meta sync fills the same rows later). */
export class MetricsService {
  constructor(
    private readonly ports: {
      metrics: Pick<MonthlyMetricsRepository, 'list' | 'findId' | 'create' | 'update' | 'delete'>
      clients: Pick<ClientRepository, 'get'>
    },
    private readonly actor: Actor,
  ) {}

  list(query: {
    clientId?: number | null
    month?: string
    page?: number
  }): Promise<PageDTO<MetricsDTO>> {
    assertStaff(this.actor)
    return this.ports.metrics.list(query)
  }

  /** @throws ConflictError when the month already has numbers for this client */
  async create(input: MetricsWriteInput): Promise<void> {
    assertStaff(this.actor)
    await this.ports.clients.get(input.clientId)
    if ((await this.ports.metrics.findId(input.clientId, input.month)) !== null) {
      throw new ConflictError(
        'This month already has numbers for this client. Edit that row instead.',
      )
    }
    await this.ports.metrics.create(input)
  }

  /** @throws ConflictError when moving the row onto a month that already exists */
  async update(id: number, input: MetricsWriteInput): Promise<void> {
    assertStaff(this.actor)
    const existing = await this.ports.metrics.findId(input.clientId, input.month)
    if (existing !== null && existing !== id) {
      throw new ConflictError('This month already has numbers for this client.')
    }
    await this.ports.metrics.update(id, input)
  }

  remove(id: number): Promise<void> {
    assertStaff(this.actor)
    return this.ports.metrics.delete(id)
  }
}
