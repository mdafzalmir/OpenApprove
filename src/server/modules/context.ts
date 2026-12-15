import 'server-only'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { Payload } from 'payload'
import { cache } from 'react'

import type { Role } from '@/lib/constants/content'
import { clientIdOf, roleOf } from '@/payload/access'
import type { User } from '@/payload-types'
import { ForbiddenError, UnauthenticatedError } from '@/server/errors'

import { getPayloadClient } from './payload'

/** Who is acting. Passed to services, which never see Payload. */
export interface Actor {
  userId: number
  role: Role
  /** Client users: their client. Staff: null. */
  clientId: number | null
}

/** Per-request context for repositories (steering 03, rule 4). */
export interface RequestContext extends Actor {
  payload: Payload
  user: User
}

/**
 * Resolves the session from the request cookies once per request (React `cache`).
 * Returns null when not logged in or when a client user has no client linked.
 */
export const getRequestContext = cache(async (): Promise<RequestContext | null> => {
  // Read headers first: it marks the route as per-request, so nothing touches the DB at build time.
  const requestHeaders = await headers()
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: requestHeaders })
  if (!user || user.collection !== 'users') return null

  const role = roleOf(user)
  if (!role) return null
  const clientId = clientIdOf(user)
  if (role === 'client' && clientId === null) return null

  return { payload, user, userId: user.id, role, clientId }
})

/** For pages: the current context, or a redirect to /login. */
export async function requireSessionOrRedirect(nextPath?: string): Promise<RequestContext> {
  const ctx = await getRequestContext()
  if (!ctx) redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login')
  return ctx
}

/**
 * For actions and route handlers: the current context.
 * @throws UnauthenticatedError when not logged in
 */
export async function requireSession(): Promise<RequestContext> {
  const ctx = await getRequestContext()
  if (!ctx) throw new UnauthenticatedError()
  return ctx
}

/**
 * Like {@link requireSession} but staff only.
 * @throws ForbiddenError for client users
 */
export async function requireStaff(): Promise<RequestContext> {
  const ctx = await requireSession()
  if (ctx.role !== 'staff') throw new ForbiddenError()
  return ctx
}

/** Strips the Payload handle, leaving what services are allowed to know. */
export function toActor(ctx: RequestContext): Actor {
  return { userId: ctx.userId, role: ctx.role, clientId: ctx.clientId }
}
