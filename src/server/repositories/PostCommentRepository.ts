import 'server-only'

import { MANAGE_PAGE_SIZE } from '@/lib/constants/manage'

/** Upper bound when loading the threads of a page of posts. */
const COMMENTS_PER_REQUEST = 500
import { relId } from '@/payload/access'
import type { PostComment } from '@/payload-types'
import type { CommentDTO, PageDTO } from '@/server/dto'
import { NotFoundError } from '@/server/errors'

import { allOf, searchWhere, toPage } from './mappers'
import { guardBulk, guardPayload } from './payload-errors'
import { TenantRepository } from './TenantRepository'

export interface CommentListQuery {
  clientId?: number | null
  postId?: number
  search?: string
  page?: number
  limit?: number
}

const toDTO = (c: PostComment): CommentDTO => {
  const post = typeof c.post === 'object' ? c.post : null
  const author = typeof c.author === 'object' && c.author ? c.author : null
  return {
    id: c.id,
    postId: relId(c.post),
    postTitle: post?.title ?? null,
    clientId: relId(c.client),
    body: c.body,
    authorName: author ? author.name?.trim() || author.email : null,
    authorRole: c.authorRole ?? null,
    createdAt: c.createdAt,
  }
}

/** Feedback thread on posts. The collection hook copies the tenant and author from the post and session. */
export class PostCommentRepository extends TenantRepository {
  async list(query: CommentListQuery): Promise<PageDTO<CommentDTO>> {
    const result = await this.ctx.payload.find({
      collection: 'post-comments',
      where: this.scope(
        allOf(
          searchWhere(['body'], query.search),
          query.postId ? { post: { equals: query.postId } } : null,
        ),
        query.clientId,
      ),
      sort: '-createdAt',
      limit: query.limit ?? MANAGE_PAGE_SIZE,
      page: query.page ?? 1,
      depth: 1,
      ...this.localOptions,
    })
    return toPage(result, toDTO)
  }

  /** Comments of several posts at once, oldest first (caller's tenant only). */
  async listForPosts(postIds: number[]): Promise<CommentDTO[]> {
    if (postIds.length === 0) return []
    const { docs } = await this.ctx.payload.find({
      collection: 'post-comments',
      where: this.scope({ post: { in: postIds } }),
      sort: 'createdAt',
      limit: COMMENTS_PER_REQUEST,
      depth: 1,
      ...this.localOptions,
    })
    return docs.map(toDTO)
  }

  /** Adds a comment as the current user. The caller checks the post is in scope. */
  async create(postId: number, body: string): Promise<CommentDTO> {
    const doc = await guardPayload(() =>
      this.ctx.payload.create({
        collection: 'post-comments',
        data: { post: postId, body },
        depth: 1,
        ...this.localOptions,
      }),
    )
    return toDTO(doc)
  }

  async delete(id: number): Promise<void> {
    const doc = await this.ctx.payload
      .findByID({ collection: 'post-comments', id, depth: 0, ...this.localOptions })
      .catch(() => null)
    if (!doc) throw new NotFoundError()
    this.assertInScope(doc.client)
    await guardPayload(() =>
      this.ctx.payload.delete({ collection: 'post-comments', id, ...this.localOptions }),
    )
  }

  async deleteByPost(postId: number): Promise<void> {
    await guardBulk(() =>
      this.ctx.payload.delete({
        collection: 'post-comments',
        where: { post: { equals: postId } },
        ...this.localOptions,
      }),
    )
  }

  async deleteByClient(clientId: number): Promise<void> {
    this.assertClientInScope(clientId)
    await guardBulk(() =>
      this.ctx.payload.delete({
        collection: 'post-comments',
        where: { client: { equals: clientId } },
        ...this.localOptions,
      }),
    )
  }
}
