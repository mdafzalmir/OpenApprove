import 'server-only'

import { relId } from '@/payload/access'

import { TenantRepository } from './TenantRepository'

/** Asset requests. Grows in phase 4. */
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
}
