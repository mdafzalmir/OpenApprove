'use server'

import type { ActionResult } from '@/server/action-result'

import { formObject, zId } from '../shared/fields'
import { staffMutation } from '../shared/staff'
import { packageSchema, updatePackageSchema } from './packages.schemas'

export async function createPackageAction(
  formData: FormData,
): Promise<ActionResult<{ id: number }>> {
  return staffMutation(async (c) => ({
    id: await c.packages.create(packageSchema.parse(formObject(formData))),
  }))
}

export async function updatePackageAction(formData: FormData): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    const { id, ...input } = updatePackageSchema.parse(formObject(formData))
    await c.packages.update(id, input)
    return null
  })
}

/** Blocked for the last package or one that clients still use. */
export async function deletePackageAction(id: number): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    await c.packages.remove(zId.parse(id))
    return null
  })
}
