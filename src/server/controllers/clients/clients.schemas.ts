import { z } from 'zod'

import { CLIENT_STATUSES } from '@/lib/constants/content'

import {
  zCheckbox,
  zEmail,
  zId,
  zOptionalEmail,
  zOptionalText,
  zPickedId,
  zText,
  zYmd,
} from '../shared/fields'

const clientFields = {
  name: zText(120, 'Name'),
  business: zOptionalText(160),
  phone: zOptionalText(40),
  packageId: zPickedId('Choose a package.'),
  status: z.enum(CLIENT_STATUSES),
  startDate: zYmd,
  notes: zOptionalText(4000),
  metaPageId: zOptionalText(64),
  metaIgUserId: zOptionalText(64),
}

/** New client: the email becomes the client's login. */
export const onboardClientSchema = z.object({ ...clientFields, email: zEmail })

export const updateClientSchema = z.object({
  id: zId,
  ...clientFields,
  email: zOptionalEmail,
  metaAccessToken: zOptionalText(1024),
  removeMetaToken: zCheckbox,
})

export const issueLoginSchema = z.object({ clientId: zId, email: zOptionalEmail.optional() })
