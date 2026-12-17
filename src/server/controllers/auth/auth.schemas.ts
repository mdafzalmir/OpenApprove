import { z } from 'zod'

import { MIN_PASSWORD_LENGTH } from '@/lib/constants/manage'

export const loginSchema = z.object({
  email: z.email('Enter a valid email address.').trim().toLowerCase().max(254),
  password: z.string().min(1, 'Enter your password.').max(200),
  next: z.string().max(500).optional(),
})

export type LoginInput = z.infer<typeof loginSchema>

/** First-run owner signup: name, email and the password twice. */
export const firstStaffSchema = z
  .object({
    name: z.string().trim().max(120, 'Use at most 120 characters.').transform((v) => v || null),
    email: z.email('Enter a valid email address.').trim().toLowerCase().max(254),
    password: z
      .string()
      .min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`)
      .max(200, 'Use at most 200 characters.'),
    confirm: z.string().max(200),
  })
  .refine((v) => v.password === v.confirm, { message: 'The two passwords are different. Type the same one twice.', path: ['confirm'] })
