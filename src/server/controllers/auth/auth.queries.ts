import 'server-only'

import type { SessionDTO } from '@/server/dto'
import { getRequestContext, type RequestContext } from '@/server/modules/context'

export function toSessionDTO(ctx: RequestContext): SessionDTO {
  return {
    userId: ctx.userId,
    name: ctx.user.name?.trim() || ctx.user.email.split('@')[0] || 'there',
    email: ctx.user.email,
    role: ctx.role,
    clientId: ctx.clientId,
  }
}

/** Current session for pages, or null when logged out. */
export async function getSession(): Promise<SessionDTO | null> {
  const ctx = await getRequestContext()
  return ctx ? toSessionDTO(ctx) : null
}
