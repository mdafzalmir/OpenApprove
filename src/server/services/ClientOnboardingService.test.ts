import { describe, expect, it, vi } from 'vitest'

import { ForbiddenError, ValidationError } from '@/server/errors'

import {
  ClientOnboardingService,
  type OnboardingPorts,
  type OnboardInput,
} from './ClientOnboardingService'

const staff = { userId: 1, role: 'staff' as const, clientId: null }

const input: OnboardInput = {
  name: 'Acme Cafe',
  business: null,
  email: 'Owner@Acme.test ',
  phone: null,
  packageId: 7,
  status: 'Onboarding',
  startDate: '2026-12-14',
  notes: null,
  metaPageId: null,
  metaIgUserId: null,
}

function fakePorts(overrides: Partial<OnboardingPorts> = {}): OnboardingPorts {
  return {
    clients: {
      create: vi.fn().mockResolvedValue({ id: 42, name: 'Acme Cafe' }),
      get: vi.fn().mockResolvedValue({ id: 42, name: 'Acme Cafe', email: 'owner@acme.test' }),
    },
    packages: {
      get: vi
        .fn()
        .mockResolvedValue({
          id: 7,
          name: 'Foundation',
          deliverables: { reel: 2, post: 2, carousel: 0, story: 0 },
        }),
    },
    users: {
      findByEmail: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 5 }),
      update: vi.fn().mockResolvedValue(undefined),
      loginsForClients: vi.fn().mockResolvedValue(new Map()),
    },
    posts: { create: vi.fn().mockResolvedValue({ id: 1 }) },
    settings: { get: vi.fn().mockResolvedValue({ defaultInstructions: 'Please review.' }) },
    removeClient: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  } as OnboardingPorts
}

describe('ClientOnboardingService.onboard', () => {
  it('creates the client, a client login and a Planned calendar', async () => {
    const ports = fakePorts()
    const result = await new ClientOnboardingService(ports, staff).onboard(input)

    expect(result).toMatchObject({ clientId: 42, email: 'owner@acme.test', postsCreated: 4 })
    expect(result.tempPassword).toHaveLength(12)
    expect(ports.users.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'owner@acme.test',
        role: 'client',
        clientId: 42,
        password: result.tempPassword,
        mustChangePassword: true,
      }),
    )
    expect(ports.posts.create).toHaveBeenCalledTimes(4)
    expect(ports.posts.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'Planned', instructions: 'Please review.' }),
    )
  })

  it('undoes the client when the calendar fails', async () => {
    const ports = fakePorts({ posts: { create: vi.fn().mockRejectedValue(new Error('db down')) } })
    await expect(new ClientOnboardingService(ports, staff).onboard(input)).rejects.toThrow(
      'db down',
    )
    expect(ports.removeClient).toHaveBeenCalledWith(42)
  })

  it('refuses an email that already has a login, before creating anything', async () => {
    const ports = fakePorts()
    vi.mocked(ports.users.findByEmail).mockResolvedValue({ id: 3 } as never)
    await expect(new ClientOnboardingService(ports, staff).onboard(input)).rejects.toBeInstanceOf(
      ValidationError,
    )
    expect(ports.clients.create).not.toHaveBeenCalled()
  })

  it('is staff only', async () => {
    const client = { userId: 9, role: 'client' as const, clientId: 42 }
    await expect(
      new ClientOnboardingService(fakePorts(), client).onboard(input),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })
})

describe('ClientOnboardingService.issueLogin', () => {
  it('resets the password of an existing login', async () => {
    const ports = fakePorts()
    vi.mocked(ports.users.loginsForClients).mockResolvedValue(
      new Map([[42, { userId: 5, email: 'owner@acme.test' }]]),
    )
    const creds = await new ClientOnboardingService(ports, staff).issueLogin(42)
    expect(ports.users.update).toHaveBeenCalledWith(5, {
      password: creds.tempPassword,
      mustChangePassword: true,
    })
    expect(ports.users.create).not.toHaveBeenCalled()
  })
})
