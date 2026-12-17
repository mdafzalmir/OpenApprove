import type { Role } from '@/lib/constants/content'
import { AppError, ConflictError, InvalidCredentialsError } from '@/server/errors'

/** What AuthService needs from the data layer (implemented by AuthRepository). */
export interface AuthPort {
  login(
    email: string,
    password: string,
  ): Promise<{ kind: 'ok'; userId: number; role: Role } | { kind: 'invalid' } | { kind: 'locked' }>
  logout(): Promise<void>
  refresh(): Promise<boolean>
  hasAnyUser(): Promise<boolean>
  createFirstStaff(input: { name: string | null; email: string; password: string }): Promise<boolean>
}

/** Where each role lands after login (steering 01, navigation model). */
export const LANDING_PATH: Record<Role, string> = {
  staff: '/workspace/overview',
  client: '/workspace/overview',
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

  /**
   * Owner signup on a brand-new install: creates the first login (always staff) and logs in.
   * @throws ConflictError once any login exists (the form is only for the very first account)
   */
  async createFirstStaff(input: { name: string | null; email: string; password: string }): Promise<{ role: Role }> {
    const email = input.email.trim().toLowerCase()
    const created = await this.auth.createFirstStaff({ ...input, email })
    if (!created) throw new ConflictError('The owner account already exists. Log in instead.')
    return this.login(email, input.password)
  }

  /** A brand-new install has no logins: the owner must create the first (staff) account. */
  async needsFirstUser(): Promise<boolean> {
    return !(await this.auth.hasAnyUser())
  }
}
