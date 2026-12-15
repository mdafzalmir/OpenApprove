import type { Role } from '@/lib/constants/content'
import { AppError, InvalidCredentialsError } from '@/server/errors'

/** What AuthService needs from the data layer (implemented by AuthRepository). */
export interface AuthPort {
  login(
    email: string,
    password: string,
  ): Promise<{ kind: 'ok'; userId: number; role: Role } | { kind: 'invalid' } | { kind: 'locked' }>
  logout(): Promise<void>
  refresh(): Promise<boolean>
}

/** Where each role lands after login (steering 01, navigation model). */
export const LANDING_PATH: Record<Role, string> = {
  staff: '/workspace/overview',
  client: '/workspace/approvals',
}

/**
 * Returns `next` only when it is a safe same-site path the role may open, else the role's landing page.
 * Blocks open redirects such as `//evil.com` or `https://evil.com`.
 */
export function resolveLandingPath(role: Role, next?: string | null): string {
  if (next && next.startsWith('/') && !next.startsWith('//') && !next.includes('\\')) {
    if (next.startsWith('/workspace')) return next
    if (role === 'staff' && next.startsWith('/admin')) return next
  }
  return LANDING_PATH[role]
}

export class AuthService {
  constructor(private readonly auth: AuthPort) {}

  /**
   * Logs a user in (the repository sets the cookie).
   * @throws InvalidCredentialsError for wrong email/password
   * @throws AppError (FORBIDDEN) when the account is temporarily locked
   */
  async login(email: string, password: string): Promise<{ userId: number; role: Role }> {
    const outcome = await this.auth.login(email.trim().toLowerCase(), password)
    if (outcome.kind === 'invalid') throw new InvalidCredentialsError()
    if (outcome.kind === 'locked') {
      throw new AppError(
        'FORBIDDEN',
        'This account is locked for a few minutes after too many attempts. Please try again later.',
        423,
      )
    }
    return { userId: outcome.userId, role: outcome.role }
  }

  logout(): Promise<void> {
    return this.auth.logout()
  }

  refresh(): Promise<boolean> {
    return this.auth.refresh()
  }
}
