import 'server-only'

import type { AssetRequestStatus } from '@/lib/constants/content'
import { MANAGE_PAGE_SIZE } from '@/lib/constants/manage'
import { ymdToIso } from '@/lib/dates'
import { relId } from '@/payload/access'
import type { AssetRequest, Media } from '@/payload-types'
import type { AssetRequestDTO, PageDTO } from '@/server/dto'
import { NotFoundError } from '@/server/errors'

import { allOf, populated, searchWhere, toFileSummary, toPage, toYmd } from './mappers'
import { guardBulk, guardPayload } from './payload-errors'
import { TenantRepository } from './TenantRepository'

export interface AssetRequestWriteInput {
  clientId: number
  title: string
  dueDate: string
  instructions: string | null
  status: AssetRequestStatus
  /** Client may send several files (false: exactly one). */
  allowMultiple: boolean
}

export interface AssetRequestListQuery {
  clientId?: number | null
  search?: string
  status?: AssetRequestStatus
  page?: number
}

const toDTO = (r: AssetRequest): AssetRequestDTO => ({
  id: r.id,
  clientId: relId(r.client),
  title: r.title,
  dueDate: toYmd(r.dueDate),
  instructions: r.instructions ?? null,
  status: r.status,
  // Rows created before the option existed accept several files (the column default).
  allowMultiple: r.allowMultiple ?? true,
  uploads: populated<Media>(r.uploads?.docs).map(toFileSummary),
})

/** Asset requests: what the agency needs the client to upload. */
export class AssetRequestRepository extends TenantRepository {
  /** Open requests per client id (caller's tenant only). */
  async countOpenPerClient(): Promise<Map<number, number>> {
    const { docs } = await this.ctx.payload.find({
      collection: 'asset-requests',
      where: this.scope({ status: { equals: 'Open' } }),
      select: { client: true },
      depth: 0,
      pagination: false,
      ...this.localOptions,
    })
    const counts = new Map<number, number>()
    for (const doc of docs) {
      const id = relId(doc.client)
      if (id !== null) counts.set(id, (counts.get(id) ?? 0) + 1)
    }
    return counts
  }

  /** Open first, then by due date. Includes up to 20 uploaded files per request. */
  async list(query: AssetRequestListQuery): Promise<PageDTO<AssetRequestDTO>> {
    const result = await this.ctx.payload.find({
      collection: 'asset-requests',
      where: this.scope(
        allOf(
          searchWhere(['title', 'instructions'], query.search),
          query.status ? { status: { equals: query.status } } : null,
        ),
        query.clientId,
      ),
      // "Open" sorts after "Fulfilled", so descending puts open requests first.
      sort: ['-status', 'dueDate'],
      limit: MANAGE_PAGE_SIZE,
      page: query.page ?? 1,
      depth: 1,
      joins: { uploads: { limit: 20, sort: '-createdAt' } },
      ...this.localOptions,
    })
    return toPage(result, toDTO)
  }

  /**
   * One request (without its uploads).
   * @throws NotFoundError when missing or outside the caller's tenant
   */
  async get(id: number): Promise<AssetRequestDTO> {
    return { ...toDTO(await this.find(id)), uploads: [] }
  }

  /** @throws NotFoundError when missing or outside the caller's tenant */
  async clientIdOf(id: number): Promise<number | null> {
    return relId((await this.find(id)).client)
  }

  async create(input: AssetRequestWriteInput): Promise<void> {
    this.assertClientInScope(input.clientId)
    await guardPayload(() =>
      this.ctx.payload.create({
        collection: 'asset-requests',
        data: this.toData(input),
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  async update(id: number, input: AssetRequestWriteInput): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.update({
        collection: 'asset-requests',
        id,
        data: this.toData(input),
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  async setStatus(id: number, status: AssetRequestStatus): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.update({
        collection: 'asset-requests',
        id,
        data: { status },
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  /** Uploaded files stay; their link to the request is cleared by the database. */
  async delete(id: number): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.delete({ collection: 'asset-requests', id, ...this.localOptions }),
    )
  }

  async deleteByClient(clientId: number): Promise<void> {
    this.assertClientInScope(clientId)
    await guardBulk(() =>
      this.ctx.payload.delete({
        collection: 'asset-requests',
        where: { client: { equals: clientId } },
        ...this.localOptions,
      }),
    )
  }

  private async find(id: number): Promise<AssetRequest> {
    const doc = await this.ctx.payload
      .findByID({ collection: 'asset-requests', id, depth: 0, ...this.localOptions })
      .catch(() => null)
    if (!doc) throw new NotFoundError()
    this.assertInScope(doc.client)
    return doc
  }

  private toData(input: AssetRequestWriteInput) {
    return {
      client: input.clientId,
      title: input.title,
      dueDate: ymdToIso(input.dueDate),
      instructions: input.instructions,
      status: input.status,
      allowMultiple: input.allowMultiple,
    }
  }
}
