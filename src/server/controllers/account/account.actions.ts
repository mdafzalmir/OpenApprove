'use server'

import { runAction, type ActionResult } from '@/server/action-result'
import { createContainer } from '@/server/modules/container'
import { requireSession, requireStaff } from '@/server/modules/context'

import { enforceRateLimit } from '../shared/rate-limit'
import { formObject } from '../shared/fields'
import { revalidateWorkspace } from '../shared/staff'
import { changePasswordSchema, setPasswordSchema } from './account.schemas'

/**
 * Replaces a temporary password (after a staff reset) with one the person chose.
 * Rate limited per user; refreshes the workspace so the prompt disappears.
 */
export async function setOwnPasswordAction(formData: FormData): Promise<ActionResult<null>> {
  const result = await runAction(async () => {
    const ctx = await requireSession()
    const { password } = setPasswordSchema.parse(formObject(formData))
    await enforceRateLimit('passwordChange', String(ctx.userId))
    await createContainer(ctx).account.replaceTemporaryPassword(password)
    return null
  })
  if (result.ok) revalidateWorkspace()
  return result
}

/** Staff: change your own password (Settings → Account). Rate limited per user. */
export async function changeOwnPasswordAction(formData: FormData): Promise<ActionResult<null>> {
  return runAction(async () => {
    const ctx = await requireStaff()
    const { current, password } = changePasswordSchema.parse(formObject(formData))
    await enforceRateLimit('passwordChange', String(ctx.userId))
    await createContainer(ctx).account.changeOwnPassword(current, password)
    return null
  })
}
