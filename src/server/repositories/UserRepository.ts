import 'server-only'

import type { Where } from 'payload'

import type { Role } from '@/lib/constants/content'
import { MANAGE_PAGE_SIZE } from '@/lib/constants/manage'
import { relId } from '@/payload/access'
import type { User } from '@/payload-types'
import type { ClientLoginDTO, PageDTO, UserDTO } from '@/server/dto'
import { NotFoundError } from '@/server/errors'

import { allOf, searchWhere, toPage } from './mappers'
import { guardBulk, guardPayload } from './payload-errors'
import { TenantRepository } from './TenantRepository'

export interface UserListQuery {
  clientId?: number | null
  role?: Role
  search?: string
  page?: number
}

export interface UserCreateInput {
  email: string
  name: string | null
  role: Role
  clientId: number | null
  password: string
  /** True when `password` is a temporary one the person must replace. */
  mustChangePassword?: boolean
}

/** Login accounts. Staff-only data: the service guards every call. */
export class UserRepository extends TenantRepository {
  private toDTO = (u: User): UserDTO => ({
    id: u.id,
    name: u.name ?? null,
    email: u.email,
    role: u.role,
    clientId: relId(u.client),
    createdAt: u.createdAt,
    mustChangePassword: u.mustChangePassword ?? false,
    isSelf: u.id === this.ctx.userId,
  })

  /**
   * Users, newest first. A selected client shows its login plus all staff accounts,
   * so the list never looks empty while a client is picked.
   */
  async list(query: UserListQuery): Promise<PageDTO<UserDTO>> {
    const clientFilter: Where | null = query.clientId
      ? { or: [{ client: { equals: query.clientId } }, { role: { equals: 'staff' } }] }
      : null
    const result = await this.ctx.payload.find({
      collection: 'users',
      where: allOf(
        searchWhere(['name', 'email'], query.search),
        query.role ? { role: { equals: query.role } } : null,
        clientFilter,
      ),
      sort: ['role', 'email'],
      limit: MANAGE_PAGE_SIZE,
      page: query.page ?? 1,
      depth: 0,
      ...this.localOptions,
    })
    return toPage(result, this.toDTO)
  }

  /** @throws NotFoundError */
  async get(id: number): Promise<UserDTO> {
    const doc = await this.ctx.payload
      .findByID({ collection: 'users', id, depth: 0, ...this.localOptions })
      .catch(() => null)
    if (!doc) throw new NotFoundError()
    return this.toDTO(doc)
  }

  async findByEmail(email: string): Promise<UserDTO | null> {
    const { docs } = await this.ctx.payload.find({
      collection: 'users',
      where: { email: { equals: email.trim().toLowerCase() } },
      limit: 1,
      depth: 0,
      ...this.localOptions,
    })
    return docs[0] ? this.toDTO(docs[0]) : null
  }

  /** The login of each client in `clientIds` (one per client). */
  async loginsForClients(clientIds: number[]): Promise<Map<number, ClientLoginDTO>> {
    const map = new Map<number, ClientLoginDTO>()
    if (clientIds.length === 0) return map
    const { docs } = await this.ctx.payload.find({
      collection: 'users',
      where: { client: { in: clientIds } },
      select: { email: true, client: true },
      pagination: false,
      depth: 0,
      ...this.localOptions,
    })
    for (const u of docs) {
      const clientId = relId(u.client)
      if (clientId !== null) map.set(clientId, { userId: u.id, email: u.email })
    }
    return map
  }

  /**
   * True when `password` is the current password of `email`. Uses Payload's own check, so
   * wrong tries count towards the account lock like a normal login.
   */
  async verifyPassword(email: string, password: string): Promise<boolean> {
    try {
      const result = await this.ctx.payload.login({ collection: 'users', data: { email, password } })
      return Boolean(result.user)
    } catch {
      return false
    }
  }

  countStaff(): Promise<number> {
    return this.ctx.payload
      .count({ collection: 'users', where: { role: { equals: 'staff' } }, ...this.localOptions })
      .then((r) => r.totalDocs)
  }

  async create(input: UserCreateInput): Promise<UserDTO> {
    const doc = await guardPayload(() =>
      this.ctx.payload.create({
        collection: 'users',
        data: {
          email: input.email.trim().toLowerCase(),
          name: input.name,
          role: input.role,
          client: input.role === 'client' ? input.clientId : null,
          password: input.password,
          mustChangePassword: input.mustChangePassword ?? false,
        },
        depth: 0,
        ...this.localOptions,
      }),
    )
    return this.toDTO(doc)
  }

  async update(
    id: number,
    input: {
      name?: string | null
      email?: string
      password?: string
      mustChangePassword?: boolean
    },
  ): Promise<void> {
    await this.get(id)
    await guardPayload(() =>
      this.ctx.payload.update({
        collection: 'users',
        id,
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.email !== undefined ? { email: input.email.trim().toLowerCase() } : {}),
          ...(input.password !== undefined ? { password: input.password } : {}),
          ...(input.mustChangePassword !== undefined
            ? { mustChangePassword: input.mustChangePassword }
            : {}),
        },
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  async delete(id: number): Promise<void> {
    await this.get(id)
    await guardPayload(() =>
      this.ctx.payload.delete({ collection: 'users', id, ...this.localOptions }),
    )
  }

  async deleteByClient(clientId: number): Promise<void> {
    await guardBulk(() =>
      this.ctx.payload.delete({
        collection: 'users',
        where: { client: { equals: clientId } },
        ...this.localOptions,
      }),
    )
  }
}
