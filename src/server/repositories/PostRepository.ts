import 'server-only'

import type { ContentType, Platform, PostStatus } from '@/lib/constants/content'
import { MANAGE_PAGE_SIZE } from '@/lib/constants/manage'
import { addDays, ymdToIso } from '@/lib/dates'
import { relId } from '@/payload/access'
import type { Media, Post } from '@/payload-types'
import type { PageDTO, PostDTO } from '@/server/dto'
import { NotFoundError } from '@/server/errors'

import { allOf, populated, searchWhere, toFileSummary, toPage, toYmd } from './mappers'
import { guardBulk, guardPayload } from './payload-errors'
import { TenantRepository } from './TenantRepository'

export interface PostWriteInput {
  clientId: number
  title: string
  date: string
  type: ContentType
  platforms: Platform[]
  status: PostStatus
  caption: string | null
  instructions: string | null
}

export interface PostListQuery {
  clientId?: number | null
  search?: string
  status?: PostStatus
  /** Any of these statuses (wins over `status`). */
  statuses?: readonly PostStatus[]
  /** Only posts on or after this day (`YYYY-MM-DD`). */
  from?: string
  newestFirst?: boolean
  page?: number
}

export interface PostStatRow {
  id: number
  title: string
  clientId: number | null
  status: PostStatus
  type: ContentType
  date: string
}

const toDTO = (p: Post): PostDTO => ({
  id: p.id,
  clientId: relId(p.client),
  title: p.title,
  date: toYmd(p.date),
  type: p.type,
  platforms: p.platforms,
  status: p.status,
  caption: p.caption ?? null,
  instructions: p.instructions ?? null,
  media: populated<Media>(p.media).map(toFileSummary),
  links: (p.creativeLinks ?? []).flatMap((l) =>
    l.id ? [{ id: l.id, url: l.url, label: l.label ?? null }] : [],
  ),
})

/** Posts (content calendar items). */
export class PostRepository extends TenantRepository {
  /** Number of posts in `status` per client id (caller's tenant only). */
  async countByStatusPerClient(status: PostStatus): Promise<Map<number, number>> {
    const { docs } = await this.ctx.payload.find({
      collection: 'posts',
      where: this.scope({ status: { equals: status } }),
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

  /** Posts of one client planned in `[from, to]` per content type. */
  async countByTypeInRange(
    clientId: number,
    from: string,
    to: string,
  ): Promise<Partial<Record<ContentType, number>>> {
    const { docs } = await this.ctx.payload.find({
      collection: 'posts',
      where: this.scope(
        {
          and: [
            { date: { greater_than_equal: ymdToIso(from) } },
            { date: { less_than: ymdToIso(addDays(to, 1)) } },
          ],
        },
        clientId,
      ),
      select: { type: true },
      depth: 0,
      pagination: false,
      ...this.localOptions,
    })
    const counts: Partial<Record<ContentType, number>> = {}
    for (const d of docs) counts[d.type] = (counts[d.type] ?? 0) + 1
    return counts
  }

  /** Posts with creatives populated, by date (earliest first unless `newestFirst`). */
  async list(query: PostListQuery): Promise<PageDTO<PostDTO>> {
    const statuses = query.statuses?.length ? query.statuses : query.status ? [query.status] : []
    const result = await this.ctx.payload.find({
      collection: 'posts',
      where: this.scope(
        allOf(
          searchWhere(['title', 'caption'], query.search),
          statuses.length ? { status: { in: statuses } } : null,
          query.from ? { date: { greater_than_equal: ymdToIso(query.from) } } : null,
        ),
        query.clientId,
      ),
      sort: query.newestFirst ? '-date' : 'date',
      limit: MANAGE_PAGE_SIZE,
      page: query.page ?? 1,
      depth: 1,
      ...this.localOptions,
    })
    return toPage(result, toDTO)
  }

  /** Every post of one client dated in `[from, to]`, by date, with creatives (calendar grid). */
  async listInRange(clientId: number, from: string, to: string): Promise<PostDTO[]> {
    const { docs } = await this.ctx.payload.find({
      collection: 'posts',
      where: this.scope(this.dateRange(from, to), clientId),
      sort: 'date',
      pagination: false,
      depth: 1,
      ...this.localOptions,
    })
    return docs.map(toDTO)
  }

  /**
   * Lightweight rows for charts: only id, title, client, status, type and date are read.
   * @param clientId null for all clients (staff)
   */
  async statsInRange(clientId: number | null, from: string, to: string): Promise<PostStatRow[]> {
    const { docs } = await this.ctx.payload.find({
      collection: 'posts',
      where: this.scope(this.dateRange(from, to), clientId),
      select: { title: true, client: true, status: true, type: true, date: true },
      sort: 'date',
      pagination: false,
      depth: 0,
      ...this.localOptions,
    })
    return docs.map((p) => ({
      id: p.id,
      title: p.title,
      clientId: relId(p.client),
      status: p.status,
      type: p.type,
      date: toYmd(p.date),
    }))
  }

  private dateRange(from: string, to: string) {
    return {
      and: [
        { date: { greater_than_equal: ymdToIso(from) } },
        { date: { less_than: ymdToIso(addDays(to, 1)) } },
      ],
    }
  }

  /** @throws NotFoundError when missing or outside the caller's tenant */
  async get(id: number): Promise<PostDTO> {
    return toDTO(await this.find(id, 1))
  }

  async create(input: PostWriteInput): Promise<PostDTO> {
    this.assertClientInScope(input.clientId)
    const doc = await guardPayload(() =>
      this.ctx.payload.create({
        collection: 'posts',
        data: this.toData(input),
        depth: 1,
        ...this.localOptions,
      }),
    )
    return toDTO(doc)
  }

  async update(id: number, input: PostWriteInput): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.update({
        collection: 'posts',
        id,
        data: this.toData(input),
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  async setStatus(id: number, status: PostStatus): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.update({
        collection: 'posts',
        id,
        data: { status },
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  /** Current creative ids, in order. */
  async mediaIds(id: number): Promise<number[]> {
    const doc = await this.find(id)
    return (doc.media ?? []).map(relId).filter((m): m is number => m !== null)
  }

  /** Replaces the creatives. The Posts hook deletes media that were removed. */
  async setMedia(id: number, mediaIds: number[]): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.update({
        collection: 'posts',
        id,
        data: { media: mediaIds },
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  /** Replaces the creative links (pass existing ids to keep rows). */
  async setLinks(
    id: number,
    links: ReadonlyArray<{ id?: string; url: string; label: string | null }>,
  ): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.update({
        collection: 'posts',
        id,
        data: { creativeLinks: links.map((l) => ({ ...l })) },
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  /** Deletes one post. Its comments must be deleted first; the Posts hook deletes its creatives. */
  async delete(id: number): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.delete({ collection: 'posts', id, ...this.localOptions }),
    )
  }

  async deleteByClient(clientId: number): Promise<void> {
    this.assertClientInScope(clientId)
    await guardBulk(() =>
      this.ctx.payload.delete({
        collection: 'posts',
        where: { client: { equals: clientId } },
        ...this.localOptions,
      }),
    )
  }

  /** Client id of a post (for tenant checks in services). */
  async clientIdOf(id: number): Promise<number | null> {
    return relId((await this.find(id)).client)
  }

  private async find(id: number, depth = 0): Promise<Post> {
    const doc = await this.ctx.payload
      .findByID({ collection: 'posts', id, depth, ...this.localOptions })
      .catch(() => null)
    if (!doc) throw new NotFoundError()
    this.assertInScope(doc.client)
    return doc
  }

  private toData(input: PostWriteInput) {
    return {
      client: input.clientId,
      title: input.title,
      date: ymdToIso(input.date),
      type: input.type,
      platforms: input.platforms,
      status: input.status,
      caption: input.caption,
      instructions: input.instructions,
    }
  }
}
