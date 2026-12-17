import { generateTempPassword } from '@/lib/crypto/temp-password'
import type { CredentialsDTO, PageDTO, UserDTO } from '@/server/dto'
import { ConflictError, ValidationError } from '@/server/errors'
import type { Actor } from '@/server/modules/context'
import type { UserListQuery, UserRepository } from '@/server/repositories/UserRepository'

import { assertStaff } from './guards'

const EMAIL_TAKEN = 'A login with this email already exists.'

/**
 * Login accounts. Rules: emails are unique, nobody deletes their own account, and the
 * last staff account can never be removed (otherwise nobody could manage the portal).
 */
export class UserService {
  constructor(
    private readonly users: Pick<
      UserRepository,
      | 'list'
      | 'get'
      | 'findByEmail'
      | 'countStaff'
      | 'create'
      | 'update'
      | 'delete'
      | 'loginsForClients'
    >,
    private readonly actor: Actor,
  ) {}

  list(query: UserListQuery): Promise<PageDTO<UserDTO>> {
    assertStaff(this.actor)
    return this.users.list(query)
  }

  /** Ids of the clients in `clientIds` that already have a login. */
  async clientsWithLogin(clientIds: number[]): Promise<Set<number>> {
    assertStaff(this.actor)
    return new Set((await this.users.loginsForClients(clientIds)).keys())
  }

  /**
   * Adds a staff login. A blank password gets a generated one, returned once.
   * @throws ValidationError when the email is taken
   */
  async createStaff(input: {
    name: string | null
    email: string
    password: string | null
  }): Promise<CredentialsDTO> {
    assertStaff(this.actor)
    const email = input.email.trim().toLowerCase()
    if (await this.users.findByEmail(email))
      throw new ValidationError(EMAIL_TAKEN, { email: [EMAIL_TAKEN] })
    const tempPassword = input.password || generateTempPassword()
    await this.users.create({
      email,
      name: input.name,
      role: 'staff',
      clientId: null,
      password: tempPassword,
      mustChangePassword: !input.password,
    })
    return { email, tempPassword }
  }

  /** @throws ValidationError when the new email belongs to someone else */
  async update(id: number, input: { name: string | null; email: string }): Promise<void> {
    assertStaff(this.actor)
    const email = input.email.trim().toLowerCase()
    const owner = await this.users.findByEmail(email)
    if (owner && owner.id !== id) throw new ValidationError(EMAIL_TAKEN, { email: [EMAIL_TAKEN] })
    await this.users.update(id, { name: input.name, email })
  }

  /** Sets a new temporary password and returns it once. */
  async resetPassword(id: number): Promise<CredentialsDTO> {
    assertStaff(this.actor)
    const user = await this.users.get(id)
    const tempPassword = generateTempPassword()
    await this.users.update(id, { password: tempPassword, mustChangePassword: true })
    return { email: user.email, tempPassword }
  }

  /** @throws ConflictError for your own account or the last staff account */
  async remove(id: number): Promise<void> {
    assertStaff(this.actor)
    if (id === this.actor.userId)
      throw new ConflictError("You can't delete your own account while logged in.")
    const user = await this.users.get(id)
    if (user.role === 'staff' && (await this.users.countStaff()) <= 1) {
      throw new ConflictError('This is the only staff account. Add another staff login first.')
    }
    await this.users.delete(id)
  }
}
