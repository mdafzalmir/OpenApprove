'use server'

import type { ActionResult } from '@/server/action-result'

import { formObject } from '../shared/fields'
import { staffMutation } from '../shared/staff'
import { settingsSchema } from './settings.schemas'

/** Saves the white-label settings (agency name, contacts, default instructions). */
export async function updateSettingsAction(formData: FormData): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    await c.settings.update(settingsSchema.parse(formObject(formData)))
    return null
  })
}

/** Deletes the sample clients and everything that belongs to them. Never offered again afterwards. */
export async function removeDemoDataAction(): Promise<ActionResult<{ removed: number }>> {
  return staffMutation(async (c) => ({ removed: await c.demo.remove() }))
}
