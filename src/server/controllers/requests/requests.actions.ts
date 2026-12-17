'use server'

import type { AssetRequestStatus } from '@/lib/constants/content'
import type { ActionResult } from '@/server/action-result'

import { formObject, zId } from '../shared/fields'
import { staffMutation } from '../shared/staff'
import { requestSchema, requestStatusSchema, updateRequestSchema } from './requests.schemas'

export async function createRequestAction(formData: FormData): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    await c.requests.create(requestSchema.parse(formObject(formData)))
    return null
  })
}

export async function updateRequestAction(formData: FormData): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    const { id, ...input } = updateRequestSchema.parse(formObject(formData))
    await c.requests.update(id, input)
    return null
  })
}

/** One-click "Mark done" / "Reopen". */
export async function setRequestStatusAction(
  id: number,
  status: AssetRequestStatus,
): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    const input = requestStatusSchema.parse({ id, status })
    await c.requests.setStatus(input.id, input.status)
    return null
  })
}

/** Uploaded files are kept (they stay in Media). */
export async function deleteRequestAction(id: number): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    await c.requests.remove(zId.parse(id))
    return null
  })
}
