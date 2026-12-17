import 'server-only'

import type { MediaCategory } from '@/lib/constants/content'
import { relId } from '@/payload/access'
import type { Media } from '@/payload-types'
import type { MediaDTO } from '@/server/dto'
import { NotFoundError } from '@/server/errors'

import { toFileSummary } from './mappers'
import { guardBulk, guardPayload } from './payload-errors'
import { TenantRepository } from './TenantRepository'

/** Metadata of an object already uploaded to R2 and verified by the service. */
export interface StoredFileInput {
  clientId: number
  prefix: string
  filename: string
  mimeType: string
  filesize: number
}

const toDTO = (m: Media): MediaDTO => ({
  ...toFileSummary(m),
  clientId: relId(m.client),
  category: m.category,
  assetRequestId: relId(m.assetRequest),
  uploadedByRole: m.uploadedByRole ?? null,
  createdAt: m.createdAt,
})

/** Images and videos. Deleting a doc makes the storage plugin delete the R2 object. */
export class MediaRepository extends TenantRepository {
  async create(
    file: StoredFileInput,
    meta: { category: MediaCategory; assetRequestId: number | null },
  ): Promise<MediaDTO> {
    this.assertClientInScope(file.clientId)
    const doc = await guardPayload(() =>
      this.ctx.payload.create({
        collection: 'media',
        data: {
          client: file.clientId,
          category: meta.category,
          assetRequest: meta.assetRequestId,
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

  async delete(id: number): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.delete({ collection: 'media', id, ...this.localOptions }),
    )
  }

  async deleteByClient(clientId: number): Promise<void> {
    this.assertClientInScope(clientId)
    await guardBulk(() =>
      this.ctx.payload.delete({
        collection: 'media',
        where: { client: { equals: clientId } },
        ...this.localOptions,
      }),
    )
  }

  /** Files already attached to an asset request (caller's tenant only). */
  async countForRequest(assetRequestId: number): Promise<number> {
    const { totalDocs } = await this.ctx.payload.count({
      collection: 'media',
      where: this.scope({ assetRequest: { equals: assetRequestId } }),
      ...this.localOptions,
    })
    return totalDocs
  }

  /** True when a record already points at this object (so it must not be aborted). */
  async existsForObject(prefix: string, filename: string): Promise<boolean> {
    const { totalDocs } = await this.ctx.payload.count({
      collection: 'media',
      where: { and: [{ prefix: { equals: prefix } }, { filename: { equals: filename } }] },
      ...this.localOptions,
    })
    return totalDocs > 0
  }

  /** @throws NotFoundError when missing or outside the caller's tenant */
  async clientIdOf(id: number): Promise<number | null> {
    return relId((await this.find(id)).client)
  }

  private async find(id: number): Promise<Media> {
    const doc = await this.ctx.payload
      .findByID({ collection: 'media', id, depth: 0, ...this.localOptions })
      .catch(() => null)
    if (!doc) throw new NotFoundError()
    this.assertInScope(doc.client)
    return doc
  }
}
