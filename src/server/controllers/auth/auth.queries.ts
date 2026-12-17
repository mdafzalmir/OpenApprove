import 'server-only'

import type { SessionDTO } from '@/server/dto'
import { createPublicContainer } from '@/server/modules/container'
import { getRequestContext, type RequestContext } from '@/server/modules/context'

export function toSessionDTO(ctx: RequestContext): SessionDTO {
  return {
    userId: ctx.userId,
    name: ctx.user.name?.trim() || ctx.user.email.split('@')[0] || 'there',
    email: ctx.user.email,
    role: ctx.role,
    clientId: ctx.clientId,
    mustChangePassword: ctx.user.mustChangePassword === true,
  }
}

/** Current session for pages, or null when logged out. */
export async function getSession(): Promise<SessionDTO | null> {
  const ctx = await getRequestContext()
  return ctx ? toSessionDTO(ctx) : null
}

/** Where the owner creates the very first (staff) account on a new install. */
export const FIRST_USER_PATH = '/setup'

/** True on a brand-new install with no logins yet. Always checked per request. */
export async function needsFirstUser(): Promise<boolean> {
  const { auth } = await createPublicContainer()
  return auth.needsFirstUser()
}
