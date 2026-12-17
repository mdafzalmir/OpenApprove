import 'server-only'

import { MANAGE_PAGE_SIZE } from '@/lib/constants/manage'
import { relId } from '@/payload/access'
import type { ActivityUpdate } from '@/payload-types'
import type { ActivityDTO, PageDTO } from '@/server/dto'

import { searchWhere, toPage } from './mappers'
import { guardBulk } from './payload-errors'
import { TenantRepository } from './TenantRepository'

const toDTO = (a: ActivityUpdate): ActivityDTO => ({
  id: a.id,
  clientId: relId(a.client),
  message: a.message,
  action: a.action,
  actorRole: a.actorRole ?? null,
  createdAt: a.createdAt,
})

/** Audit trail. Written only by collection hooks; read here. */
export class ActivityRepository extends TenantRepository {
  async list(query: {
    clientId?: number | null
    search?: string
    page?: number
  }): Promise<PageDTO<ActivityDTO>> {
    const result = await this.ctx.payload.find({
      collection: 'activity-updates',
      where: this.scope(searchWhere(['message'], query.search) ?? {}, query.clientId),
      sort: '-createdAt',
      limit: MANAGE_PAGE_SIZE,
      page: query.page ?? 1,
      depth: 0,
      ...this.localOptions,
    })
    return toPage(result, toDTO)
  }

  /** Used only when a whole client is deleted. */
  async deleteByClient(clientId: number): Promise<void> {
    this.assertClientInScope(clientId)
    await guardBulk(() =>
      this.ctx.payload.delete({
        collection: 'activity-updates',
        where: { client: { equals: clientId } },
        ...this.localOptions,
      }),
    )
  }
}
