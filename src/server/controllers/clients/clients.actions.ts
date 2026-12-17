'use server'

import type { ActionResult } from '@/server/action-result'
import type { ClientOnboardedDTO, CredentialsDTO } from '@/server/dto'

import { formObject, zId } from '../shared/fields'
import { staffMutation } from '../shared/staff'
import { issueLoginSchema, onboardClientSchema, updateClientSchema } from './clients.schemas'

/** "Add client": creates the client, its login (temporary password shown once) and the 30-day calendar. */
export async function onboardClientAction(
  formData: FormData,
): Promise<ActionResult<ClientOnboardedDTO>> {
  return staffMutation((c) => c.onboarding.onboard(onboardClientSchema.parse(formObject(formData))))
}

/** Saves client details (and optionally a new or removed Meta token). */
export async function updateClientAction(formData: FormData): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    const { id, ...input } = updateClientSchema.parse(formObject(formData))
    await c.clients.update(id, input)
    return null
  })
}

/** Deletes a client with all of its content, files and login. */
export async function deleteClientAction(id: number): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    await c.clients.remove(zId.parse(id))
    return null
  })
}

/** Creates the client's login, or resets its password. Returns the new temporary password once. */
export async function issueClientLoginAction(input: {
  clientId: number
  email?: string | null
}): Promise<ActionResult<CredentialsDTO>> {
  return staffMutation((c) => {
    const { clientId, email } = issueLoginSchema.parse(input)
    return c.onboarding.issueLogin(clientId, email)
  })
}
