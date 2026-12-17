import 'server-only'

import type { Deliverables } from '@/lib/constants/content'
import { relId } from '@/payload/access'
import type { Package } from '@/payload-types'
import type { PackageDTO, PackageOptionDTO } from '@/server/dto'
import { NotFoundError } from '@/server/errors'
import type { RequestContext } from '@/server/modules/context'

import { guardPayload } from './payload-errors'

export interface PackageWriteInput {
  name: string
  description: string | null
  sortOrder: number
  deliverables: Deliverables
  services: string[]
}

const toOption = (p: Package): PackageOptionDTO => ({
  id: p.id,
  name: p.name,
  description: p.description ?? null,
  deliverables: {
    reel: p.deliverables.reel,
    post: p.deliverables.post,
    carousel: p.deliverables.carousel,
    story: p.deliverables.story,
  },
  services: (p.services ?? []).map((s) => s.label),
})

/** Packages are agency-wide (not tenant data). Writes are staff-only, checked by the service. */
export class PackageRepository {
  constructor(private readonly ctx: RequestContext) {}

  private get opts() {
    return { overrideAccess: true as const, user: this.ctx.user }
  }

  /** All packages in display order. */
  async listOptions(): Promise<PackageOptionDTO[]> {
    const { docs } = await this.ctx.payload.find({
      collection: 'packages',
      sort: 'sortOrder',
      pagination: false,
      depth: 0,
      ...this.opts,
    })
    return docs.map(toOption)
  }

  /** All packages with the number of clients on each. */
  async list(): Promise<PackageDTO[]> {
    const [{ docs }, clients] = await Promise.all([
      this.ctx.payload.find({
        collection: 'packages',
        sort: 'sortOrder',
        pagination: false,
        depth: 0,
        ...this.opts,
      }),
      this.ctx.payload.find({
        collection: 'clients',
        select: { package: true },
        pagination: false,
        depth: 0,
        ...this.opts,
      }),
    ])
    const counts = new Map<number, number>()
    for (const c of clients.docs) {
      const id = relId(c.package)
      if (id !== null) counts.set(id, (counts.get(id) ?? 0) + 1)
    }
    return docs.map((p) => ({
      ...toOption(p),
      sortOrder: p.sortOrder ?? 0,
      clientCount: counts.get(p.id) ?? 0,
    }))
  }

  /** @throws NotFoundError */
  async get(id: number): Promise<PackageOptionDTO> {
    const doc = await this.ctx.payload
      .findByID({ collection: 'packages', id, depth: 0, ...this.opts })
      .catch(() => null)
    if (!doc) throw new NotFoundError('That package no longer exists.')
    return toOption(doc)
  }

  count(): Promise<number> {
    return this.ctx.payload.count({ collection: 'packages', ...this.opts }).then((r) => r.totalDocs)
  }

  async create(input: PackageWriteInput): Promise<number> {
    const doc = await guardPayload(() =>
      this.ctx.payload.create({ collection: 'packages', data: this.toData(input), ...this.opts }),
    )
    return doc.id
  }

  async update(id: number, input: PackageWriteInput): Promise<void> {
    await guardPayload(() =>
      this.ctx.payload.update({
        collection: 'packages',
        id,
        data: this.toData(input),
        ...this.opts,
      }),
    )
  }

  /** The collection hook blocks deleting the last package or one still in use. */
  async delete(id: number): Promise<void> {
    await guardPayload(() => this.ctx.payload.delete({ collection: 'packages', id, ...this.opts }))
  }

  private toData(input: PackageWriteInput) {
    return {
      name: input.name,
      description: input.description,
      sortOrder: input.sortOrder,
      deliverables: input.deliverables,
      services: input.services.map((label) => ({ label })),
    }
  }
}
