import 'server-only'

import type { MetricSource } from '@/lib/constants/content'
import { MANAGE_PAGE_SIZE } from '@/lib/constants/manage'
import { relId } from '@/payload/access'
import type { MonthlyMetric } from '@/payload-types'
import type { MetricsDTO, PageDTO } from '@/server/dto'
import { NotFoundError } from '@/server/errors'

import { allOf, toPage } from './mappers'
import { guardBulk, guardPayload } from './payload-errors'
import { TenantRepository } from './TenantRepository'

export interface MetricsWriteInput {
  clientId: number
  month: string
  reach: number
  views: number
  engagement: number
  publishedCount: number
  profileVisits: number
  source: MetricSource
}

const toDTO = (m: MonthlyMetric): MetricsDTO => ({
  id: m.id,
  clientId: relId(m.client),
  month: m.month,
  reach: m.reach ?? 0,
  views: m.views ?? 0,
  engagement: m.engagement ?? 0,
  publishedCount: m.publishedCount ?? 0,
  profileVisits: m.profileVisits ?? 0,
  source: m.source,
  syncedAt: m.syncedAt ?? null,
})

/** One row per client per month (unique index on client + month). */
export class MonthlyMetricsRepository extends TenantRepository {
  async list(query: {
    clientId?: number | null
    month?: string
    page?: number
  }): Promise<PageDTO<MetricsDTO>> {
    const result = await this.ctx.payload.find({
      collection: 'monthly-metrics',
      where: this.scope(
        allOf(query.month ? { month: { equals: query.month } } : null),
        query.clientId,
      ),
      sort: '-month',
      limit: MANAGE_PAGE_SIZE,
      page: query.page ?? 1,
      depth: 0,
      ...this.localOptions,
    })
    return toPage(result, toDTO)
  }

  /**
   * Rows for months `[fromMonth, toMonth]` (`YYYY-MM`), for charts.
   * @param clientId null for all clients (staff)
   */
  async inMonths(
    clientId: number | null,
    fromMonth: string,
    toMonth: string,
  ): Promise<MetricsDTO[]> {
    const { docs } = await this.ctx.payload.find({
      collection: 'monthly-metrics',
      where: this.scope(
        {
          and: [
            { month: { greater_than_equal: fromMonth } },
            { month: { less_than_equal: toMonth } },
          ],
        },
        clientId,
      ),
      sort: 'month',
      pagination: false,
      depth: 0,
      ...this.localOptions,
    })
    return docs.map(toDTO)
  }

  /** Id of the row for this client and month, if any. */
  async findId(clientId: number, month: string): Promise<number | null> {
    const { docs } = await this.ctx.payload.find({
      collection: 'monthly-metrics',
      where: this.scope({ month: { equals: month } }, clientId),
      limit: 1,
      depth: 0,
      select: { month: true },
      ...this.localOptions,
    })
    return docs[0]?.id ?? null
  }

  async create(input: MetricsWriteInput): Promise<void> {
    this.assertClientInScope(input.clientId)
    await guardPayload(() =>
      this.ctx.payload.create({
        collection: 'monthly-metrics',
        data: this.toData(input),
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  async update(id: number, input: MetricsWriteInput): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.update({
        collection: 'monthly-metrics',
        id,
        data: this.toData(input),
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  async delete(id: number): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.delete({ collection: 'monthly-metrics', id, ...this.localOptions }),
    )
  }

  async deleteByClient(clientId: number): Promise<void> {
    this.assertClientInScope(clientId)
    await guardBulk(() =>
      this.ctx.payload.delete({
        collection: 'monthly-metrics',
        where: { client: { equals: clientId } },
        ...this.localOptions,
      }),
    )
  }

  private async find(id: number): Promise<MonthlyMetric> {
    const doc = await this.ctx.payload
      .findByID({ collection: 'monthly-metrics', id, depth: 0, ...this.localOptions })
      .catch(() => null)
    if (!doc) throw new NotFoundError()
    this.assertInScope(doc.client)
    return doc
  }

  private toData(input: MetricsWriteInput) {
    return {
      client: input.clientId,
      month: input.month,
      reach: input.reach,
      views: input.views,
      engagement: input.engagement,
      publishedCount: input.publishedCount,
      profileVisits: input.profileVisits,
      source: input.source,
    }
  }
}
