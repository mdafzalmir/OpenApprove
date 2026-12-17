import { z } from 'zod'

import { ASSET_REQUEST_STATUSES } from '@/lib/constants/content'

import { zCheckbox, zId, zOptionalText, zPickedId, zText, zYmd } from '../shared/fields'

const requestFields = {
  clientId: zPickedId('Choose a client.'),
  title: zText(160, 'Title'),
  dueDate: zYmd,
  instructions: zOptionalText(2000),
  allowMultiple: zCheckbox,
  status: z.enum(ASSET_REQUEST_STATUSES),
}

export const requestSchema = z.object(requestFields)
export const updateRequestSchema = z.object({ id: zId, ...requestFields })
export const requestStatusSchema = z.object({ id: zId, status: z.enum(ASSET_REQUEST_STATUSES) })
