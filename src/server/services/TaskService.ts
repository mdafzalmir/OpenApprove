import type { TaskStatus } from '@/lib/constants/content'
import type { PageDTO, TaskDTO } from '@/server/dto'
import { ForbiddenError } from '@/server/errors'
import type { Actor } from '@/server/modules/context'
import type { ClientRepository } from '@/server/repositories/ClientRepository'
import type {
  TaskListQuery,
  TaskRepository,
  TaskWriteInput,
} from '@/server/repositories/TaskRepository'

import { assertStaff } from './guards'

/** Staff task management. Completion time is stamped by the Tasks collection hook. */
export class TaskService {
  constructor(
    private readonly ports: {
      tasks: Pick<TaskRepository, 'list' | 'get' | 'create' | 'update' | 'setStatus' | 'delete'>
      clients: Pick<ClientRepository, 'get'>
    },
    private readonly actor: Actor,
  ) {}

  list(query: TaskListQuery): Promise<PageDTO<TaskDTO>> {
    assertStaff(this.actor)
    return this.ports.tasks.list(query)
  }

  async create(input: TaskWriteInput): Promise<void> {
    assertStaff(this.actor)
    await this.ports.clients.get(input.clientId)
    await this.ports.tasks.create(input)
  }

  update(id: number, input: TaskWriteInput): Promise<void> {
    assertStaff(this.actor)
    return this.ports.tasks.update(id, input)
  }

  setStatus(id: number, status: TaskStatus): Promise<void> {
    assertStaff(this.actor)
    return this.ports.tasks.setStatus(id, status)
  }

  /**
   * Client users tick their own to-dos (R9.2): only tasks whose owner is the client.
   * Staff may toggle any task. Tenant scope comes from the repository.
   * @throws NotFoundError for tasks outside the caller's tenant
   * @throws ForbiddenError when a client user tries to change an agency task
   */
  async setOwnStatus(id: number, status: TaskStatus): Promise<void> {
    if (this.actor.role === 'client') {
      const task = await this.ports.tasks.get(id)
      if (task.owner !== 'client')
        throw new ForbiddenError('This task is for the team, so only they can tick it off.')
    }
    await this.ports.tasks.setStatus(id, status)
  }

  remove(id: number): Promise<void> {
    assertStaff(this.actor)
    return this.ports.tasks.delete(id)
  }
}
