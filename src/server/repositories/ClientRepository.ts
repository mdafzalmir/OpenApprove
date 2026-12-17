import 'server-only'

import type { ClientStatus } from '@/lib/constants/content'
import { MANAGE_PAGE_SIZE } from '@/lib/constants/manage'
import { ymdToIso } from '@/lib/dates'
import { relId } from '@/payload/access'
import type { Client } from '@/payload-types'
import type { ClientDTO, ClientOptionDTO, PageDTO } from '@/server/dto'
import { NotFoundError } from '@/server/errors'

import { allOf, searchWhere, toPage, toYmd } from './mappers'
import { guardPayload } from './payload-errors'
import { TenantRepository } from './TenantRepository'

const toOption = (c: Pick<Client, 'id' | 'name' | 'business' | 'status'>): ClientOptionDTO => ({
  id: c.id,
  name: c.name,
  business: c.business ?? null,
  status: c.status,
})

export interface ClientWriteInput {
  name: string
  business: string | null
  email: string | null
  phone: string | null
  packageId: number
  status: ClientStatus
  startDate: string
  notes: string | null
  metaPageId: string | null
  metaIgUserId: string | null
  /** Typed only to replace the saved token; the collection hook encrypts it. */
  metaAccessToken?: string | null
  removeMetaToken?: boolean
}

export interface ClientListQuery {
  search?: string
  status?: ClientStatus
  page?: number
}

/** Client record without login info (the service adds it). */
export type ClientRecord = Omit<ClientDTO, 'login'>

const toRecord = (c: Client): ClientRecord => ({
  id: c.id,
  name: c.name,
  business: c.business ?? null,
  email: c.email ?? null,
  phone: c.phone ?? null,
  status: c.status,
  startDate: toYmd(c.startDate),
  packageId: relId(c.package),
  notes: c.notes ?? null,
  metaPageId: c.metaPageId ?? null,
  metaIgUserId: c.metaIgUserId ?? null,
  metaTokenHint: c.metaTokenHint ?? null,
})

/** Clients, scoped by `id` (a client user can only see their own record). */
export class ClientRepository extends TenantRepository {
  /** Every client visible to the caller, sorted by name, for the client switcher. */
  async listOptions(): Promise<ClientOptionDTO[]> {
    const { docs } = await this.ctx.payload.find({
      collection: 'clients',
      where: this.scope({}, undefined, 'id'),
      sort: 'name',
      limit: 500,
      depth: 0,
      pagination: false,
      select: { name: true, business: true, status: true },
      ...this.localOptions,
    })
    return docs.map(toOption)
  }

  /**
   * One client the caller may see.
   * @throws NotFoundError when it does not exist or is outside the caller's tenant
   */
  async getOption(id: number): Promise<ClientOptionDTO> {
    const doc = await this.find(id)
    return toOption(doc)
  }

  /** Clients whose contact email is one of `emails` (id and name only). */
  async findByEmails(emails: readonly string[]): Promise<Array<{ id: number; name: string }>> {
    if (emails.length === 0) return []
    const { docs } = await this.ctx.payload.find({
      collection: 'clients',
      where: this.scope({ email: { in: [...emails] } }, undefined, 'id'),
      select: { name: true },
      pagination: false,
      depth: 0,
      ...this.localOptions,
    })
    return docs.map((c) => ({ id: c.id, name: c.name }))
  }

  /** Full records for the management list. */
  async list(query: ClientListQuery): Promise<PageDTO<ClientRecord>> {
    const result = await this.ctx.payload.find({
      collection: 'clients',
      where: this.scope(
        allOf(
          searchWhere(['name', 'business', 'email'], query.search),
          query.status ? { status: { equals: query.status } } : null,
        ),
        undefined,
        'id',
      ),
      sort: 'name',
      limit: MANAGE_PAGE_SIZE,
      page: query.page ?? 1,
      depth: 0,
      ...this.localOptions,
    })
    return toPage(result, toRecord)
  }

  /** @throws NotFoundError */
  async get(id: number): Promise<ClientRecord> {
    return toRecord(await this.find(id))
  }

  async create(input: ClientWriteInput): Promise<ClientRecord> {
    const doc = await guardPayload(() =>
      this.ctx.payload.create({
        collection: 'clients',
        data: this.toData(input),
        depth: 0,
        ...this.localOptions,
      }),
    )
    return toRecord(doc)
  }

  async update(id: number, input: ClientWriteInput): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.update({
        collection: 'clients',
        id,
        data: this.toData(input),
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  /** Deletes only the client row. Callers delete its data first (foreign keys forbid orphans). */
  async delete(id: number): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.delete({ collection: 'clients', id, ...this.localOptions }),
    )
  }

  private async find(id: number): Promise<Client> {
    this.assertClientInScope(id)
    const doc = await this.ctx.payload
      .findByID({ collection: 'clients', id, depth: 0, ...this.localOptions })
      .catch(() => null)
    if (!doc) throw new NotFoundError()
    return doc
  }

  private toData(input: ClientWriteInput) {
    return {
      name: input.name,
      business: input.business,
      email: input.email,
      phone: input.phone,
      package: input.packageId,
      status: input.status,
      startDate: ymdToIso(input.startDate),
      notes: input.notes,
      metaPageId: input.metaPageId,
      metaIgUserId: input.metaIgUserId,
      metaAccessToken: input.metaAccessToken ?? null,
      removeMetaToken: input.removeMetaToken ?? false,
    }
  }
}
