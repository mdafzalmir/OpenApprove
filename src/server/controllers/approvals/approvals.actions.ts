'use server'

import { runAction, type ActionResult } from '@/server/action-result'
import { createContainer } from '@/server/modules/container'
import { requireSession } from '@/server/modules/context'

import { enforceRateLimit } from '../shared/rate-limit'
import { formObject } from '../shared/fields'
import { revalidateWorkspace } from '../shared/staff'
import { approveSchema, requestChangesSchema } from './approvals.schemas'

/** One-tap Approve (client, own posts in review only). Rate limited with other feedback. */
export async function approvePostAction(postId: number): Promise<ActionResult<null>> {
  const result = await runAction(async () => {
    const ctx = await requireSession()
    const input = approveSchema.parse({ postId })
    await enforceRateLimit('feedback', String(ctx.userId))
    await createContainer(ctx).approvals.approve(input.postId)
    return null
  })
  if (result.ok) revalidateWorkspace()
  return result
}

/** "Ask for changes": saves the feedback as a comment and sends the post back to the team. */
export async function requestChangesAction(formData: FormData): Promise<ActionResult<null>> {
  const result = await runAction(async () => {
    const ctx = await requireSession()
    const input = requestChangesSchema.parse(formObject(formData))
    await enforceRateLimit('feedback', String(ctx.userId))
    await createContainer(ctx).approvals.requestChanges(input.postId, input.feedback)
    return null
  })
  if (result.ok) revalidateWorkspace()
  return result
}
