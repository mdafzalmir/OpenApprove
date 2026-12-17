import type { Access, FieldAccess, Where } from 'payload'

import type { Role } from '@/lib/constants/content'

/**
 * Payload access functions. These protect REST (/api), the admin panel and the Local API
 * when `overrideAccess: false`. Repositories add a second tenant check (steering 03).
 */

/** Id of a relationship value that may be populated (`{ id }`) or not (`42`). */
export function relId(value: unknown): number | null {
  if (typeof value === 'number') return value
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value)
  if (value && typeof value === 'object' && 'id' in value)
    return relId((value as { id: unknown }).id)
  return null
}

/** Role of a request user, or null when anonymous/unknown. */
export function roleOf(user: unknown): Role | null {
  if (!user || typeof user !== 'object' || !('role' in user)) return null
  const role = (user as { role: unknown }).role
  return role === 'staff' || role === 'client' ? role : null
}

export function isStaff(user: unknown): boolean {
  return roleOf(user) === 'staff'
}

/** Client id of a client user; null for staff and anonymous users. */
export function clientIdOf(user: unknown): number | null {
  if (roleOf(user) !== 'client') return null
  return relId((user as { client?: unknown }).client)
}

const NONE: Where = { id: { equals: -1 } }

/** Query constraint limiting a client user to rows of their own client. */
export function ownClientWhere(user: unknown, field = 'client'): Where {
  const clientId = clientIdOf(user)
  return clientId === null ? NONE : { [field]: { equals: clientId } }
}

export const staffOnly: Access = ({ req }) => isStaff(req.user)

export const loggedIn: Access = ({ req }) => Boolean(req.user)

export const nobody: Access = () => false

/** Staff: everything. Client user: rows where `client` is their client. */
export const staffOrOwnClient: Access = ({ req }) => {
  if (!req.user) return false
  if (isStaff(req.user)) return true
  return ownClientWhere(req.user)
}

/** For the `clients` collection itself: a client user sees only their own record. */
export const staffOrOwnClientRecord: Access = ({ req }) => {
  if (!req.user) return false
  if (isStaff(req.user)) return true
  const clientId = clientIdOf(req.user)
  return clientId === null ? false : { id: { equals: clientId } }
}

/** Staff, or the user acting on their own user record. */
export const staffOrSelf: Access = ({ req }) => {
  if (!req.user) return false
  if (isStaff(req.user)) return true
  return { id: { equals: req.user.id } }
}

export const staffField: FieldAccess = ({ req }) => isStaff(req.user)

export const nobodyField: FieldAccess = () => false
