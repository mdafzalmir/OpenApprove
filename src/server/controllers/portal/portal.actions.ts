'use server'

import type { TaskStatus } from '@/lib/constants/content'
import { runAction, type ActionResult } from '@/server/action-result'
import type { MediaDTO } from '@/server/dto'
import { createContainer, type Container } from '@/server/modules/container'
import { requireSession } from '@/server/modules/context'

import { revalidateWorkspace } from '../shared/staff'
import {
  finalizeClientAssetSchema,
  markRequestDoneSchema,
  myTaskStatusSchema,
} from './portal.schemas'

/** Runs a client-portal write for any signed-in user (services check the role) and refreshes the workspace. */
async function portalMutation<T>(fn: (c: Container) => Promise<T>): Promise<ActionResult<T>> {
  const result = await runAction(async () => fn(createContainer(await requireSession())))
  if (result.ok) revalidateWorkspace()
  return result
}

/** "I've sent everything": marks the client's own open file request as done. */
export async function markRequestDoneAction(id: number): Promise<ActionResult<null>> {
  return portalMutation(async (c) => {
    await c.requests.markDone(markRequestDoneSchema.parse({ id }).id)
    return null
  })
}

/** Ticks (or unticks) a task assigned to the client. */
export async function setMyTaskStatusAction(
  id: number,
  status: TaskStatus,
): Promise<ActionResult<null>> {
  return portalMutation(async (c) => {
    const input = myTaskStatusSchema.parse({ id, status })
    await c.tasks.setOwnStatus(input.id, input.status)
    return null
  })
}

/** Step 3 of a client upload: verify the object in R2 and attach it to the file request. */
export async function finalizeClientAssetAction(input: {
  key: string
  assetRequestId: number
}): Promise<ActionResult<MediaDTO>> {
  return portalMutation((c) => c.assets.finalizeClientAsset(finalizeClientAssetSchema.parse(input)))
}
