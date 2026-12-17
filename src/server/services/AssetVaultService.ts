import type { MediaCategory } from '@/lib/constants/content'
import {
  DOCUMENT_MIME_TYPES,
  MEDIA_MIME_TYPES,
  PRESIGN_EXPIRES_SECONDS,
  UPLOAD_MAX_BYTES,
  formatBytes,
  type UploadCollection,
} from '@/lib/constants/uploads'
import { buildObjectKey, parseObjectKey, type ObjectKeyParts } from '@/lib/uploads/object-key'
import type { DocumentDTO, MediaDTO, PageDTO, PresignedUploadDTO } from '@/server/dto'
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors'
import type { Actor } from '@/server/modules/context'
import type { AssetRequestRepository } from '@/server/repositories/AssetRequestRepository'
import type { ClientRepository } from '@/server/repositories/ClientRepository'
import type { DocumentRepository } from '@/server/repositories/DocumentRepository'
import type { MediaRepository } from '@/server/repositories/MediaRepository'
import type { PostRepository } from '@/server/repositories/PostRepository'
import type { StorageGateway } from '@/server/repositories/StorageGateway'

import { assertClient, assertStaff } from './guards'

export interface AssetVaultPorts {
  storage: Pick<StorageGateway, 'configured' | 'presignPut' | 'head' | 'delete'>
  media: Pick<MediaRepository, 'create' | 'delete' | 'existsForObject' | 'countForRequest'>
  documents: Pick<DocumentRepository, 'list' | 'create' | 'rename' | 'delete' | 'existsForObject'>
  clients: Pick<ClientRepository, 'getOption'>
  assetRequests: Pick<AssetRequestRepository, 'clientIdOf' | 'get'>
  posts: Pick<PostRepository, 'clientIdOf' | 'mediaIds' | 'setMedia'>
}

const ALLOWED: Record<UploadCollection, readonly string[]> = {
  media: MEDIA_MIME_TYPES,
  documents: DOCUMENT_MIME_TYPES,
}

const UPLOAD_GONE = "We couldn't find the uploaded file. Please try uploading it again."

/**
 * Direct-to-R2 uploads (steering 04): presign → browser PUT → finalize (verify + create doc),
 * or abort (delete the object). Also staff management of media and documents.
 */
export class AssetVaultService {
  constructor(
    private readonly ports: AssetVaultPorts,
    private readonly actor: Actor,
  ) {}

  /** Whether uploads can work at all (all R2 variables set). */
  get storageReady(): boolean {
    return this.ports.storage.configured
  }

  /**
   * Signs an upload. Client users may only upload media for their own client.
   * @throws ValidationError for a type or size that is not allowed
   * @throws NotFoundError for a client outside the caller's tenant
   * @throws UnavailableError when storage is not configured
   */
  async presign(input: {
    target: UploadCollection
    clientId: number
    fileName: string
    size: number
    contentType: string
  }): Promise<PresignedUploadDTO> {
    if (this.actor.role === 'client') {
      if (input.target !== 'media' || input.clientId !== this.actor.clientId)
        throw new NotFoundError()
    }
    this.checkFile(input.target, input.size, input.contentType)
    await this.ports.clients.getOption(input.clientId)

    const built = buildObjectKey({
      collection: input.target,
      clientId: input.clientId,
      fileName: input.fileName,
    })
    const signed = await this.ports.storage.presignPut(built.key, input.contentType, input.size)
    return {
      target: input.target,
      key: built.key,
      url: signed.url,
      headers: signed.headers,
      expiresIn: PRESIGN_EXPIRES_SECONDS,
    }
  }

  /**
   * Creates the media record for an uploaded object, optionally attaching it to a post
   * (approval creative) or an asset request. The object is deleted if anything fails.
   */
  async finalizeMedia(input: {
    key: string
    clientId: number
    category: MediaCategory
    assetRequestId: number | null
    postId: number | null
  }): Promise<MediaDTO> {
    assertStaff(this.actor)
    const parts = this.ownKey(input.key, 'media', input.clientId)
    return this.withCleanup(parts, async () => {
      if (
        input.assetRequestId !== null &&
        (await this.ports.assetRequests.clientIdOf(input.assetRequestId)) !== input.clientId
      ) {
        throw new NotFoundError()
      }
      if (
        input.postId !== null &&
        (await this.ports.posts.clientIdOf(input.postId)) !== input.clientId
      ) {
        throw new NotFoundError()
      }
      const file = await this.verify(parts)
      const media = await this.ports.media.create(file, {
        category: input.postId !== null ? 'approval_creative' : input.category,
        assetRequestId: input.assetRequestId,
      })
      if (input.postId !== null) {
        try {
          const ids = await this.ports.posts.mediaIds(input.postId)
          await this.ports.posts.setMedia(input.postId, [...ids, media.id])
        } catch (error) {
          await this.ports.media.delete(media.id).catch(() => undefined)
          throw error
        }
      }
      return media
    })
  }

  /**
   * Client user answering an asset request (R7.2): the file becomes `client_asset` media of
   * their own client, linked to one of their open requests. The object is deleted if anything fails.
   * @throws ForbiddenError for staff (they use finalizeMedia)
   * @throws NotFoundError for a key or request outside the caller's tenant
   * @throws ConflictError when the request is already done, or takes one file and already has it
   */
  async finalizeClientAsset(input: { key: string; assetRequestId: number }): Promise<MediaDTO> {
    const clientId = assertClient(this.actor)
    const parts = this.ownKey(input.key, 'media', clientId)
    return this.withCleanup(parts, async () => {
      const request = await this.ports.assetRequests.get(input.assetRequestId)
      if (request.clientId !== clientId) throw new NotFoundError()
      if (request.status !== 'Open')
        throw new ConflictError(
          'This request is already done. Ask the team to reopen it if you have more files.',
        )
      // Single-file requests take exactly one file; the UI hides the picker, this stops a second tab or retry.
      if (
        !request.allowMultiple &&
        (await this.ports.media.countForRequest(input.assetRequestId)) > 0
      ) {
        throw new ConflictError(
          'This request takes one file, and you have already sent it. Ask the team if you need to replace it.',
        )
      }
      const file = await this.verify(parts)
      return this.ports.media.create(file, {
        category: 'client_asset',
        assetRequestId: input.assetRequestId,
      })
    })
  }

  /** Creates the document record for an uploaded object. The object is deleted if anything fails. */
  async finalizeDocument(input: {
    key: string
    clientId: number
    title: string
  }): Promise<DocumentDTO> {
    assertStaff(this.actor)
    const parts = this.ownKey(input.key, 'documents', input.clientId)
    return this.withCleanup(parts, async () =>
      this.ports.documents.create(await this.verify(parts), input.title),
    )
  }

  /**
   * Deletes an object whose upload was cancelled or failed. Objects that already have a
   * record are left alone (delete the record instead).
   */
  async abort(key: string): Promise<void> {
    const parts = parseObjectKey(key)
    if (!parts) throw new NotFoundError()
    if (this.actor.role === 'client' && parts.clientId !== this.actor.clientId)
      throw new NotFoundError()
    const repo = parts.collection === 'media' ? this.ports.media : this.ports.documents
    if (await repo.existsForObject(parts.prefix, parts.filename)) return
    await this.ports.storage.delete(key)
  }

  /** Deletes the record; the storage plugin deletes the file. */
  removeMedia(id: number): Promise<void> {
    assertStaff(this.actor)
    return this.ports.media.delete(id)
  }

  listDocuments(query: Parameters<DocumentRepository['list']>[0]): Promise<PageDTO<DocumentDTO>> {
    assertStaff(this.actor)
    return this.ports.documents.list(query)
  }

  renameDocument(id: number, title: string): Promise<void> {
    assertStaff(this.actor)
    return this.ports.documents.rename(id, title)
  }

  removeDocument(id: number): Promise<void> {
    assertStaff(this.actor)
    return this.ports.documents.delete(id)
  }

  private checkFile(target: UploadCollection, size: number, contentType: string): void {
    if (!ALLOWED[target].includes(contentType)) {
      throw new ValidationError("This file type isn't supported here.", {
        file: ["This file type isn't supported here."],
      })
    }
    if (size <= 0 || size > UPLOAD_MAX_BYTES) {
      const msg = `Files can be up to ${formatBytes(UPLOAD_MAX_BYTES)}.`
      throw new ValidationError(msg, { file: [msg] })
    }
  }

  /** The key must be one we issued, for this collection and this client. */
  private ownKey(key: string, collection: UploadCollection, clientId: number): ObjectKeyParts {
    const parts = parseObjectKey(key)
    if (!parts || parts.collection !== collection || parts.clientId !== clientId)
      throw new NotFoundError(UPLOAD_GONE)
    return parts
  }

  /** HeadObject: the object exists and its real size/type are allowed. */
  private async verify(parts: ObjectKeyParts) {
    const head = await this.ports.storage.head(`${parts.prefix}/${parts.filename}`)
    if (!head) throw new NotFoundError(UPLOAD_GONE)
    const mimeType = (head.contentType ?? '').split(';')[0]?.trim().toLowerCase() ?? ''
    this.checkFile(parts.collection, head.size, mimeType)
    return {
      clientId: parts.clientId,
      prefix: parts.prefix,
      filename: parts.filename,
      mimeType,
      filesize: head.size,
    }
  }

  private async withCleanup<T>(parts: ObjectKeyParts, fn: () => Promise<T>): Promise<T> {
    try {
      return await fn()
    } catch (error) {
      await this.ports.storage.delete(`${parts.prefix}/${parts.filename}`).catch(() => undefined)
      throw error
    }
  }
}
