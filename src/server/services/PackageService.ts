import { PACKAGE_LIMITS } from '@/lib/constants/content'
import type { PackageDTO } from '@/server/dto'
import { ConflictError } from '@/server/errors'
import type { Actor } from '@/server/modules/context'
import type { PackageRepository, PackageWriteInput } from '@/server/repositories/PackageRepository'

import { assertStaff } from './guards'

/**
 * Packages (1–5, steering 01). The limits are checked here for a clear message and again by
 * collection hooks, so edits from any path keep them.
 */
export class PackageService {
  constructor(
    private readonly packages: Pick<
      PackageRepository,
      'list' | 'count' | 'create' | 'update' | 'delete'
    >,
    private readonly actor: Actor,
  ) {}

  list(): Promise<PackageDTO[]> {
    assertStaff(this.actor)
    return this.packages.list()
  }

  /** @throws ConflictError when the maximum number of packages exists */
  async create(input: PackageWriteInput): Promise<number> {
    assertStaff(this.actor)
    if ((await this.packages.count()) >= PACKAGE_LIMITS.max) {
      throw new ConflictError(
        `You can have at most ${PACKAGE_LIMITS.max} packages. Edit an existing one instead.`,
      )
    }
    return this.packages.create(input)
  }

  update(id: number, input: PackageWriteInput): Promise<void> {
    assertStaff(this.actor)
    return this.packages.update(id, input)
  }

  /** @throws ConflictError when it is the last package or clients still use it */
  async remove(id: number): Promise<void> {
    assertStaff(this.actor)
    const all = await this.packages.list()
    const pkg = all.find((p) => p.id === id)
    if (pkg && all.length <= PACKAGE_LIMITS.min)
      throw new ConflictError('At least one package must exist.')
    if (pkg && pkg.clientCount > 0) {
      throw new ConflictError(
        `${pkg.clientCount} client${pkg.clientCount === 1 ? ' is' : 's are'} on this package. Move them to another package first.`,
      )
    }
    await this.packages.delete(id)
  }
}
