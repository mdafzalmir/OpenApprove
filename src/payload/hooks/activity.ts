import type { PayloadRequest } from 'payload'

import { relId, roleOf } from '@/payload/access'

/** Every kind of entry in the activity feed. */
export const ACTIVITY_ACTIONS = [
  'client.created',
  'post.created',
  'post.status_changed',
  'comment.added',
  'media.uploaded',
  'document.uploaded',
  'asset_request.created',
  'asset_request.fulfilled',
  'task.completed',
  'metrics.updated',
] as const
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number]

interface ActivityInput {
  client: unknown
  action: ActivityAction
  entityType: string
  entityId: number | string
  message: string
}

/**
 * Writes one audit entry from inside a collection hook. Runs in the same request/transaction.
 * Never throws: a failed audit write must not block the user's change.
 */
export async function logActivity(req: PayloadRequest, input: ActivityInput): Promise<void> {
  const clientId = relId(input.client)
  if (clientId === null) return
  try {
    await req.payload.create({
      collection: 'activity-updates',
      data: {
        client: clientId,
        actor: req.user ? relId(req.user.id) : null,
        actorRole: roleOf(req.user) ?? 'system',
        action: input.action,
        entityType: input.entityType,
        entityId: String(input.entityId),
        message: input.message.slice(0, 280),
      },
      req,
      overrideAccess: true,
    })
  } catch (error) {
    req.payload.logger.error({ err: error, msg: 'Failed to write activity entry' })
  }
}
