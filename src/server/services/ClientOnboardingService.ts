import { makeDefaultCalendar } from '@/lib/calendar/make-default-calendar'
import { DEFAULT_PLATFORMS } from '@/lib/constants/content'
import { CALENDAR_SEED_CONCURRENCY } from '@/lib/constants/manage'
import { generateTempPassword } from '@/lib/crypto/temp-password'
import type { AgencySettingsDTO, ClientOnboardedDTO, CredentialsDTO } from '@/server/dto'
import { ConflictError, ValidationError } from '@/server/errors'
import type { Actor } from '@/server/modules/context'
import type { ClientRepository, ClientWriteInput } from '@/server/repositories/ClientRepository'
import type { PackageRepository } from '@/server/repositories/PackageRepository'
import type { PostRepository } from '@/server/repositories/PostRepository'
import type { UserRepository } from '@/server/repositories/UserRepository'

import { assertStaff } from './guards'

export interface OnboardingPorts {
  clients: Pick<ClientRepository, 'create' | 'get'>
  packages: Pick<PackageRepository, 'get'>
  users: Pick<UserRepository, 'findByEmail' | 'create' | 'update' | 'loginsForClients'>
  posts: Pick<PostRepository, 'create'>
  settings: { get(): Promise<AgencySettingsDTO> }
  /** Removes a half-created client and its data (ClientService.remove). */
  removeClient(clientId: number): Promise<void>
}

/** New client = client email is their login email, and both are required. */
export type OnboardInput = Omit<
  ClientWriteInput,
  'email' | 'metaAccessToken' | 'removeMetaToken'
> & { email: string }

const EMAIL_TAKEN = 'A login with this email already exists. Use a different email.'

/** Runs `fn` over `items` with at most `limit` in flight. */
async function inBatches<T>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<unknown>,
): Promise<void> {
  for (let i = 0; i < items.length; i += limit) {
    await Promise.all(items.slice(i, i + limit).map(fn))
  }
}

/**
 * Creating a client is one flow (steering 01, rule 4): the client record, its login with a
 * temporary password shown once, and the 30-day seeded calendar. If any step fails, the
 * steps already done are undone (compensation; long DB transactions are risky on a pooler).
 */
export class ClientOnboardingService {
  constructor(
    private readonly ports: OnboardingPorts,
    private readonly actor: Actor,
  ) {}

  /**
   * @throws ConflictError when the email already has a login
   * @throws NotFoundError when the package does not exist
   */
  async onboard(input: OnboardInput): Promise<ClientOnboardedDTO> {
    assertStaff(this.actor)
    const email = input.email.trim().toLowerCase()
    if (await this.ports.users.findByEmail(email))
      throw new ValidationError(EMAIL_TAKEN, { email: [EMAIL_TAKEN] })
    const pkg = await this.ports.packages.get(input.packageId)
    const settings = await this.ports.settings.get()

    const client = await this.ports.clients.create({ ...input, email })
    try {
      const tempPassword = generateTempPassword()
      await this.ports.users.create({
        email,
        name: input.name,
        role: 'client',
        clientId: client.id,
        password: tempPassword,
        mustChangePassword: true,
      })

      const items = makeDefaultCalendar({
        clientId: client.id,
        startDate: input.startDate,
        deliverables: pkg.deliverables,
      })
      await inBatches(items, CALENDAR_SEED_CONCURRENCY, (item) =>
        this.ports.posts.create({
          clientId: client.id,
          title: item.title,
          date: item.date,
          type: item.type,
          platforms: [...DEFAULT_PLATFORMS],
          status: 'Planned',
          caption: null,
          instructions: settings.defaultInstructions,
        }),
      )
      return {
        clientId: client.id,
        clientName: client.name,
        email,
        tempPassword,
        postsCreated: items.length,
      }
    } catch (error) {
      await this.ports.removeClient(client.id).catch((cleanupError: unknown) => {
        console.error('[onboarding] cleanup failed for client', client.id, cleanupError)
      })
      throw error
    }
  }

  /**
   * Gives a client a working login: resets the password of the existing login, or creates one
   * (using `email`, or the client's contact email). Returns the new temporary password once.
   * @throws ValidationError when there is no login yet and no email to create one
   * @throws ConflictError when the email belongs to another account
   */
  async issueLogin(clientId: number, email?: string | null): Promise<CredentialsDTO> {
    assertStaff(this.actor)
    const client = await this.ports.clients.get(clientId)
    const tempPassword = generateTempPassword()
    const existing = (await this.ports.users.loginsForClients([clientId])).get(clientId)
    if (existing) {
      await this.ports.users.update(existing.userId, {
        password: tempPassword,
        mustChangePassword: true,
      })
      return { email: existing.email, tempPassword }
    }

    const loginEmail = (email || client.email || '').trim().toLowerCase()
    if (!loginEmail) {
      const msg = 'Add an email for this client first.'
      throw new ValidationError(msg, { email: [msg] })
    }
    if (await this.ports.users.findByEmail(loginEmail)) throw new ConflictError(EMAIL_TAKEN)
    await this.ports.users.create({
      email: loginEmail,
      name: client.name,
      role: 'client',
      clientId,
      password: tempPassword,
      mustChangePassword: true,
    })
    return { email: loginEmail, tempPassword }
  }
}
