import { ConflictError, ValidationError } from '@/server/errors'
import type { Actor } from '@/server/modules/context'
import type { UserRepository } from '@/server/repositories/UserRepository'

import { assertStaff } from './guards'

const WRONG_CURRENT = 'Your current password is not right. Check it and try again.'

/**
 * The signed-in person's own login.
 * - Staff can change their password at any time (Settings → Account), with the current one.
 * - Client users can only replace a temporary password from the team, once per reset: the flag
 *   that allows it is cleared in the same write, so the option disappears right after.
 */
export class AccountService {
  constructor(
    private readonly ports: { users: Pick<UserRepository, 'get' | 'update' | 'verifyPassword'> },
    private readonly actor: Actor,
  ) {}

  /**
   * Replaces a temporary password with one the person chose, and clears the flag.
   * Payload keeps the current session and signs out every other one.
   * @throws ConflictError when no temporary password is waiting to be replaced
   */
  async replaceTemporaryPassword(password: string): Promise<void> {
    const me = await this.ports.users.get(this.actor.userId)
    if (!me.mustChangePassword) {
      throw new ConflictError('Your password is already set. Ask the team if you need a new one.')
    }
    await this.ports.users.update(this.actor.userId, { password, mustChangePassword: false })
  }

  /**
   * Staff: changes your own password after checking the current one. Other devices are signed out.
   * @throws ForbiddenError for client users
   * @throws ValidationError when the current password is wrong or the new one is the same
   */
  async changeOwnPassword(current: string, next: string): Promise<void> {
    assertStaff(this.actor)
    const me = await this.ports.users.get(this.actor.userId)
    if (!(await this.ports.users.verifyPassword(me.email, current))) {
      throw new ValidationError(WRONG_CURRENT, { current: [WRONG_CURRENT] })
    }
    if (current === next) {
      const msg = 'Choose a password different from the current one.'
      throw new ValidationError(msg, { password: [msg] })
    }
    await this.ports.users.update(this.actor.userId, { password: next, mustChangePassword: false })
  }
}
