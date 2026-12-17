import { z } from 'zod'

import { MIN_PASSWORD_LENGTH } from '@/lib/constants/manage'

const MISMATCH = 'The two passwords are different. Type the same one twice.'

/** "Set your password" form: the new password twice. */
export const setPasswordSchema = z
  .object({
    password: z
      .string()
      .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
      .max(200, 'Use at most 200 characters.'),
    confirm: z.string().max(200),
  })
  .refine((v) => v.password === v.confirm, { message: MISMATCH, path: ['confirm'] })

/** Staff "Change password": the current one, then the new one twice. */
export const changePasswordSchema = z
  .object({
    current: z.string().min(1, 'Enter your current password.').max(200),
    password: z
      .string()
      .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
      .max(200, 'Use at most 200 characters.'),
    confirm: z.string().max(200),
  })
  .refine((v) => v.password === v.confirm, { message: MISMATCH, path: ['confirm'] })
