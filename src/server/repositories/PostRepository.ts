import 'server-only'

import type { PostStatus } from '@/lib/constants/content'
import { relId } from '@/payload/access'

import { TenantRepository } from './TenantRepository'

/** Posts (content calendar items). Grows in phase 3. */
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
}
