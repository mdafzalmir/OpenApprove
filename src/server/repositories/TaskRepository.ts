import 'server-only'

import type { Where } from 'payload'

import type { TaskOwner, TaskStatus } from '@/lib/constants/content'
import { MANAGE_PAGE_SIZE } from '@/lib/constants/manage'
import { ymdToIso } from '@/lib/dates'
import { relId } from '@/payload/access'
import type { Task } from '@/payload-types'
import type { PageDTO, TaskDTO } from '@/server/dto'
import { NotFoundError } from '@/server/errors'

import { allOf, searchWhere, toPage, toYmd } from './mappers'
import { guardBulk, guardPayload } from './payload-errors'
import { TenantRepository } from './TenantRepository'

export interface TaskWriteInput {
  clientId: number
  title: string
  dueDate: string
  owner: TaskOwner
  status: TaskStatus
}

export interface TaskListQuery {
  clientId?: number | null
  search?: string
  status?: TaskStatus
  owner?: TaskOwner
  page?: number
}

const toDTO = (t: Task): TaskDTO => ({
  id: t.id,
  clientId: relId(t.client),
  title: t.title,
  dueDate: toYmd(t.dueDate),
  owner: t.owner,
  status: t.status,
  completedAt: t.completedAt ?? null,
})

/** To-dos for the agency or the client. */
export class TaskRepository extends TenantRepository {
  /** To do first, then by due date. */
  async list(query: TaskListQuery): Promise<PageDTO<TaskDTO>> {
    const result = await this.ctx.payload.find({
      collection: 'tasks',
      where: this.scope(
        allOf(
          searchWhere(['title'], query.search),
          query.status ? { status: { equals: query.status } } : null,
          query.owner ? { owner: { equals: query.owner } } : null,
        ),
        query.clientId,
      ),
      // "To do" sorts after "Done", so descending puts open tasks first.
      sort: ['-status', 'dueDate'],
      limit: MANAGE_PAGE_SIZE,
      page: query.page ?? 1,
      depth: 0,
      ...this.localOptions,
    })
    return toPage(result, toDTO)
  }

  /**
   * Open tasks and how many of them are past due (two COUNT queries, no rows loaded).
   * @param clientId null for all clients (staff)
   */
  async countOpen(
    clientId: number | null,
    today: string,
  ): Promise<{ open: number; overdue: number }> {
    const open: Where = { status: { equals: 'To do' } }
    const [all, late] = await Promise.all([
      this.ctx.payload.count({
        collection: 'tasks',
        where: this.scope(open, clientId),
        ...this.localOptions,
      }),
      this.ctx.payload.count({
        collection: 'tasks',
        where: this.scope({ and: [open, { dueDate: { less_than: ymdToIso(today) } }] }, clientId),
        ...this.localOptions,
      }),
    ])
    return { open: all.totalDocs, overdue: late.totalDocs }
  }

  /** @throws NotFoundError when missing or outside the caller's tenant */
  async get(id: number): Promise<TaskDTO> {
    return toDTO(await this.find(id))
  }

  async create(input: TaskWriteInput): Promise<void> {
    this.assertClientInScope(input.clientId)
    await guardPayload(() =>
      this.ctx.payload.create({
        collection: 'tasks',
        data: this.toData(input),
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  async update(id: number, input: TaskWriteInput): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.update({
        collection: 'tasks',
        id,
        data: this.toData(input),
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  async setStatus(id: number, status: TaskStatus): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.update({
        collection: 'tasks',
        id,
        data: { status },
        depth: 0,
        ...this.localOptions,
      }),
    )
  }

  async delete(id: number): Promise<void> {
    await this.find(id)
    await guardPayload(() =>
      this.ctx.payload.delete({ collection: 'tasks', id, ...this.localOptions }),
    )
  }

  async deleteByClient(clientId: number): Promise<void> {
    this.assertClientInScope(clientId)
    await guardBulk(() =>
      this.ctx.payload.delete({
        collection: 'tasks',
        where: { client: { equals: clientId } },
        ...this.localOptions,
      }),
    )
  }

  private async find(id: number): Promise<Task> {
    const doc = await this.ctx.payload
      .findByID({ collection: 'tasks', id, depth: 0, ...this.localOptions })
      .catch(() => null)
    if (!doc) throw new NotFoundError()
    this.assertInScope(doc.client)
    return doc
  }

  private toData(input: TaskWriteInput) {
    return {
      client: input.clientId,
      title: input.title,
      dueDate: ymdToIso(input.dueDate),
      owner: input.owner,
      status: input.status,
    }
  }
}
