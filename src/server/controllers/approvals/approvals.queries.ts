import 'server-only'

import { createContainer } from '@/server/modules/container'
import { requireSessionOrRedirect } from '@/server/modules/context'
import type { ApprovalItemDTO } from '@/server/services/ApprovalWorkflowService'

export type { ApprovalItemDTO }

/** Client Approvals tab: the client's posts waiting for a decision, with earlier feedback. */
export async function getClientApprovals(): Promise<ApprovalItemDTO[]> {
  const ctx = await requireSessionOrRedirect('/workspace/approvals')
  return createContainer(ctx).approvals.pending(ctx.clientId)
}
