import { z } from 'zod'

import { zOptionalEmail, zOptionalText, zText } from '../shared/fields'

export const settingsSchema = z.object({
  agencyName: zText(60, 'Agency name'),
  tagline: zOptionalText(120),
  contactPhone: zOptionalText(40),
  contactWhatsApp: z.preprocess(
    (v) =>
      typeof v === 'string'
        ? v.replace(/[\s+()-]/g, '') === ''
          ? null
          : v.replace(/[\s+()-]/g, '')
        : null,
    z
      .string()
      .regex(/^\d{8,15}$/, 'Use digits only with the country code, e.g. 919876543210.')
      .nullable(),
  ),
  contactEmail: zOptionalEmail,
  defaultInstructions: zText(1000, 'Default instructions'),
})
