import { z } from 'zod'

import { TASK_OWNERS, TASK_STATUSES } from '@/lib/constants/content'

import { zId, zPickedId, zText, zYmd } from '../shared/fields'

const taskFields = {
  clientId: zPickedId('Choose a client.'),
  title: zText(160, 'Title'),
  dueDate: zYmd,
  owner: z.enum(TASK_OWNERS),
  status: z.enum(TASK_STATUSES),
}

export const taskSchema = z.object(taskFields)
export const updateTaskSchema = z.object({ id: zId, ...taskFields })
export const taskStatusSchema = z.object({ id: zId, status: z.enum(TASK_STATUSES) })
