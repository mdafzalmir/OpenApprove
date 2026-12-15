import { z } from 'zod'

export const loginSchema = z.object({
  email: z.email('Enter a valid email address.').trim().toLowerCase().max(254),
  password: z.string().min(1, 'Enter your password.').max(200),
  next: z.string().max(500).optional(),
})

export type LoginInput = z.infer<typeof loginSchema>
