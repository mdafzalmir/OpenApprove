import { currentCycle, nextNeededType } from '@/lib/calendar/cycle'
import { DEFAULT_PLATFORMS, type PostStatus } from '@/lib/constants/content'
import { COMMENT_THREAD_LIMIT, MAX_CREATIVE_LINKS } from '@/lib/constants/manage'
import { defaultDateYmd, todayYmd } from '@/lib/dates'
import { isHttpUrl } from '@/lib/embeds/embed'
import type { AgencySettingsDTO, CommentDTO, PageDTO, PostDTO, PostDefaultsDTO } from '@/server/dto'
import { ConflictError, NotFoundError, ValidationError } from '@/server/errors'
import type { Actor } from '@/server/modules/context'
import type { ClientRepository } from '@/server/repositories/ClientRepository'
import type { PackageRepository } from '@/server/repositories/PackageRepository'
import type { PostCommentRepository } from '@/server/repositories/PostCommentRepository'
import type {
  PostListQuery,
  PostRepository,
  PostWriteInput,
} from '@/server/repositories/PostRepository'

import { assertStaff } from './guards'

export interface PostPorts {
  posts: Pick<
    PostRepository,
    | 'list'
    | 'listInRange'
    | 'get'
    | 'create'
    | 'update'
    | 'setStatus'
    | 'delete'
    | 'mediaIds'
    | 'setMedia'
    | 'setLinks'
    | 'countByTypeInRange'
  >
  comments: Pick<PostCommentRepository, 'list' | 'create' | 'delete' | 'deleteByPost'>
  clients: Pick<ClientRepository, 'get'>
  packages: Pick<PackageRepository, 'get'>
  settings: { get(): Promise<AgencySettingsDTO> }
}

/** Staff content management: posts, their creatives and comment threads. */
export class PostService {
  constructor(
    private readonly ports: PostPorts,
    private readonly actor: Actor,
  ) {}

  list(query: PostListQuery): Promise<PageDTO<PostDTO>> {
    assertStaff(this.actor)
    return this.ports.posts.list(query)
  }

  /**
   * Smart pre-fill for a new post (steering 01): today + 2, Instagram + Facebook, the default
   * instructions, and the content type the client's package still needs most this cycle.
   */
  async defaults(clientId: number | null, now: Date = new Date()): Promise<PostDefaultsDTO> {
    assertStaff(this.actor)
    const settings = await this.ports.settings.get()
    const base: PostDefaultsDTO = {
      date: defaultDateYmd(now),
      type: 'Reel',
      platforms: [...DEFAULT_PLATFORMS],
      instructions: settings.defaultInstructions,
    }
    if (clientId === null) return base
    try {
      const client = await this.ports.clients.get(clientId)
      if (client.packageId === null || !client.startDate) return base
      const pkg = await this.ports.packages.get(client.packageId)
      const cycle = currentCycle(client.startDate, todayYmd(now))
      const planned = await this.ports.posts.countByTypeInRange(clientId, cycle.from, cycle.to)
      return { ...base, type: nextNeededType(pkg.deliverables, planned) }
    } catch (error) {
      if (error instanceof NotFoundError) return base
      throw error
    }
  }

  async create(input: PostWriteInput): Promise<PostDTO> {
    assertStaff(this.actor)
    await this.ports.clients.get(input.clientId)
    return this.ports.posts.create(input)
  }

  update(id: number, input: PostWriteInput): Promise<void> {
    assertStaff(this.actor)
    return this.ports.posts.update(id, input)
  }

  /** Staff may move a post to any status (client transitions go through approvals). */
  setStatus(id: number, status: PostStatus): Promise<void> {
    assertStaff(this.actor)
    return this.ports.posts.setStatus(id, status)
  }

  /** Deletes the post with its comments and creatives. */
  async remove(id: number): Promise<void> {
    assertStaff(this.actor)
    await this.ports.posts.get(id)
    await this.ports.comments.deleteByPost(id)
    await this.ports.posts.delete(id)
  }

  /** Detaches a creative; the Posts hook deletes the file from storage. */
  async removeMedia(postId: number, mediaId: number): Promise<void> {
    assertStaff(this.actor)
    const ids = await this.ports.posts.mediaIds(postId)
    if (!ids.includes(mediaId)) throw new NotFoundError()
    await this.ports.posts.setMedia(
      postId,
      ids.filter((id) => id !== mediaId),
    )
  }

  /**
   * Adds a creative hosted elsewhere (big files, Drive, YouTube unlisted, Instagram...).
   * @throws ValidationError for a link that is not http(s)
   * @throws ConflictError when the post already has the maximum number of links
   */
  async addLink(postId: number, url: string, label: string | null): Promise<void> {
    assertStaff(this.actor)
    if (!isHttpUrl(url))
      throw new ValidationError('Use a full link starting with https://', {
        url: ['Use a full link starting with https://'],
      })
    const post = await this.ports.posts.get(postId)
    if (post.links.length >= MAX_CREATIVE_LINKS) {
      throw new ConflictError(
        `A post can have up to ${MAX_CREATIVE_LINKS} links. Remove one first.`,
      )
    }
    await this.ports.posts.setLinks(postId, [...post.links, { url: url.trim(), label }])
  }

  /** @throws NotFoundError when the link is not on this post */
  async removeLink(postId: number, linkId: string): Promise<void> {
    assertStaff(this.actor)
    const post = await this.ports.posts.get(postId)
    if (!post.links.some((l) => l.id === linkId)) throw new NotFoundError()
    await this.ports.posts.setLinks(
      postId,
      post.links.filter((l) => l.id !== linkId),
    )
  }

  /** Every post of a client dated in `[from, to]` (calendar grid). */
  listRange(clientId: number, from: string, to: string): Promise<PostDTO[]> {
    assertStaff(this.actor)
    return this.ports.posts.listInRange(clientId, from, to)
  }

  /** @throws NotFoundError when missing */
  get(id: number): Promise<PostDTO> {
    assertStaff(this.actor)
    return this.ports.posts.get(id)
  }

  /**
   * A post's comment thread, oldest first (the latest COMMENT_THREAD_LIMIT comments).
   * @throws NotFoundError when the post is missing or outside the caller's tenant
   */
  async thread(postId: number): Promise<CommentDTO[]> {
    assertStaff(this.actor)
    await this.ports.posts.get(postId)
    const page = await this.ports.comments.list({ postId, limit: COMMENT_THREAD_LIMIT })
    return [...page.items].reverse()
  }

  async addComment(postId: number, body: string): Promise<CommentDTO> {
    assertStaff(this.actor)
    await this.ports.posts.get(postId)
    return this.ports.comments.create(postId, body)
  }

  removeComment(id: number): Promise<void> {
    assertStaff(this.actor)
    return this.ports.comments.delete(id)
  }
}
