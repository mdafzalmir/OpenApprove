import type { TaskStatus } from '@/lib/constants/content'
import type { PageDTO, TaskDTO } from '@/server/dto'
import type { Actor } from '@/server/modules/context'
import type { ClientRepository } from '@/server/repositories/ClientRepository'
import type { TaskListQuery, TaskRepository, TaskWriteInput } from '@/server/repositories/TaskRepository'

import { assertStaff } from './guards'

/** Staff task management. Completion time is stamped by the Tasks collection hook. */
export class TaskService {
  constructor(
    private readonly ports: {
      tasks: Pick<TaskRepository, 'list' | 'create' | 'update' | 'setStatus' | 'delete'>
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

  remove(id: number): Promise<void> {
    assertStaff(this.actor)
    return this.ports.tasks.delete(id)
  }
}
