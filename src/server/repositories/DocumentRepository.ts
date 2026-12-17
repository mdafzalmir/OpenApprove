import 'server-only'

import { MANAGE_PAGE_SIZE } from '@/lib/constants/manage'
import { relId } from '@/payload/access'
import type { Document } from '@/payload-types'
import type { DocumentDTO, PageDTO } from '@/server/dto'
import { NotFoundError } from '@/server/errors'

import { searchWhere, toFileSummary, toPage } from './mappers'
import { guardBulk, guardPayload } from './payload-errors'
import type { StoredFileInput } from './MediaRepository'
import { TenantRepository } from './TenantRepository'

const toDTO = (d: Document): DocumentDTO => ({
  ...toFileSummary(d),
  clientId: relId(d.client),
  title: d.title,
  createdAt: d.createdAt,
})

/** Agency documents shared with a client (download only for clients). */
export class DocumentRepository extends TenantRepository {
  async list(query: {
    clientId?: number | null
    search?: string
    page?: number
  }): Promise<PageDTO<DocumentDTO>> {
    const result = await this.ctx.payload.find({
      collection: 'documents',
      where: this.scope(searchWhere(['title', 'filename'], query.search) ?? {}, query.clientId),
      sort: '-createdAt',
      limit: MANAGE_PAGE_SIZE,
      page: query.page ?? 1,
      depth: 0,
      ...this.localOptions,
    })
    return toPage(result, toDTO)
  }

  async create(file: StoredFileInput, title: string): Promise<DocumentDTO> {
    this.assertClientInScope(file.clientId)
    const doc = await guardPayload(() =>
      this.ctx.payload.create({
        collection: 'documents',
        data: {
          client: file.clientId,
          title,
          prefix: file.prefix,
          filename: file.filename,
          mimeType: file.mimeType,
          filesize: file.filesize,
        },
        depth: 0,
        ...this.localOptions,
      }),
    )
    return toDTO(doc)
  }

  async rename(id: number, title: string): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.update({
        collection: 'documents',
        id,
        data: { title },
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  async delete(id: number): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.delete({ collection: 'documents', id, ...this.localOptions }),
    )
  }

  async deleteByClient(clientId: number): Promise<void> {
    this.assertClientInScope(clientId)
    await guardBulk(() =>
      this.ctx.payload.delete({
        collection: 'documents',
        where: { client: { equals: clientId } },
        ...this.localOptions,
      }),
    )
  }

  async existsForObject(prefix: string, filename: string): Promise<boolean> {
    const { totalDocs } = await this.ctx.payload.count({
      collection: 'documents',
      where: { and: [{ prefix: { equals: prefix } }, { filename: { equals: filename } }] },
      ...this.localOptions,
    })
    return totalDocs > 0
  }

  private async find(id: number): Promise<Document> {
    const doc = await this.ctx.payload
      .findByID({ collection: 'documents', id, depth: 0, ...this.localOptions })
      .catch(() => null)
    if (!doc) throw new NotFoundError()
    this.assertInScope(doc.client)
    return doc
  }
}
