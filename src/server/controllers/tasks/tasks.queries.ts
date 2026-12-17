import 'server-only'

import {
  TASK_OWNERS,
  TASK_STATUSES,
  type TaskOwner,
  type TaskStatus,
} from '@/lib/constants/content'
import { defaultDateYmd } from '@/lib/dates'
import type { PageDTO, TaskDTO } from '@/server/dto'

import { zOptionalEnum } from '../shared/fields'
import { listParams, param, staffContainer, type RawSearchParams } from '../shared/staff'

export interface TasksTabDTO {
  list: PageDTO<TaskDTO>
  status: TaskStatus | null
  owner: TaskOwner | null
  defaultDate: string
}

/** Staff Tasks tab: the selected client's tasks, open first. */
export async function getTasksTab(clientId: number, raw: RawSearchParams): Promise<TasksTabDTO> {
  const container = await staffContainer('/workspace/tasks')
  const { search, page } = listParams(raw)
  const status = zOptionalEnum(TASK_STATUSES).parse(param(raw, 'status')) ?? null
  const owner = zOptionalEnum(TASK_OWNERS).parse(param(raw, 'owner')) ?? null
  const list = await container.tasks.list({
    clientId,
    search,
    page,
    status: status ?? undefined,
    owner: owner ?? undefined,
  })
  return { list, status, owner, defaultDate: defaultDateYmd() }
}
