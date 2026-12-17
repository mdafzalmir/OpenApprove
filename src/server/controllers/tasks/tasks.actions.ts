'use server'

import type { TaskStatus } from '@/lib/constants/content'
import type { ActionResult } from '@/server/action-result'

import { formObject, zId } from '../shared/fields'
import { staffMutation } from '../shared/staff'
import { taskSchema, taskStatusSchema, updateTaskSchema } from './tasks.schemas'

export async function createTaskAction(formData: FormData): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    await c.tasks.create(taskSchema.parse(formObject(formData)))
    return null
  })
}

export async function updateTaskAction(formData: FormData): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    const { id, ...input } = updateTaskSchema.parse(formObject(formData))
    await c.tasks.update(id, input)
    return null
  })
}

/** One-click done / not done. */
export async function setTaskStatusAction(
  id: number,
  status: TaskStatus,
): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    const input = taskStatusSchema.parse({ id, status })
    await c.tasks.setStatus(input.id, input.status)
    return null
  })
}

export async function deleteTaskAction(id: number): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    await c.tasks.remove(zId.parse(id))
    return null
  })
}
