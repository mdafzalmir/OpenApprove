import 'server-only'

import { login, logout, refresh } from '@payloadcms/next/auth'

import { roleOf } from '@/payload/access'
import type { Role } from '@/lib/constants/content'
import { payloadConfig } from '@/server/modules/payload'

/** Thrown error shape from Payload auth operations (AuthenticationError, LockedAuth...). */
interface PayloadAuthError {
  status?: number
}

export type LoginOutcome =
  | { kind: 'ok'; userId: number; role: Role }
  | { kind: 'invalid' }
  | { kind: 'locked' }

/**
 * Wraps Payload's Next.js auth helpers, which set and clear the HTTP-only session cookie.
 * Needs no RequestContext: these run before (login) or around (logout/refresh) a session.
 */
export class AuthRepository {
  /** Verifies credentials and sets the session cookie on success. */
  async login(email: string, password: string): Promise<LoginOutcome> {
    try {
      const result = await login({ collection: 'users', config: payloadConfig, email, password })
      const role = roleOf(result.user)
      if (!result.user || !role) return { kind: 'invalid' }
      return { kind: 'ok', userId: result.user.id, role }
    } catch (error) {
      const status = (error as PayloadAuthError | undefined)?.status
      if (status === 423) return { kind: 'locked' }
      if (status === 401 || status === 400) return { kind: 'invalid' }
      throw error
    }
  }

  /** Ends the current session and clears the cookie. Safe to call when logged out. */
  async logout(): Promise<void> {
    await logout({ config: payloadConfig })
  }

  /** Issues a fresh token for the current session (sliding 30-day session). */
  async refresh(): Promise<boolean> {
    try {
      const result = await refresh({ config: payloadConfig })
      return result.success
    } catch {
      return false
    }
  }
}
