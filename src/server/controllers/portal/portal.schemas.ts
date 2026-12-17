import { z } from 'zod'

import { TASK_STATUSES } from '@/lib/constants/content'

import { zId } from '../shared/fields'

export const markRequestDoneSchema = z.object({ id: zId })

export const myTaskStatusSchema = z.object({ id: zId, status: z.enum(TASK_STATUSES) })

export const finalizeClientAssetSchema = z.object({
  key: z.string().trim().min(10).max(300),
  assetRequestId: zId,
})
