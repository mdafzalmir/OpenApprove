import { z } from 'zod'

import { zId, zText } from '../shared/fields'

export const approveSchema = z.object({ postId: zId })

export const requestChangesSchema = z.object({
  postId: zId,
  feedback: zText(2000, 'Your feedback'),
})
