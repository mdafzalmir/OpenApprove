import { describe, expect, it, vi } from 'vitest'

import { DEMO_CLIENT_EMAILS } from '@/lib/constants/demo'
import { ForbiddenError } from '@/server/errors'

import { DemoDataService, type DemoDataPorts } from './DemoDataService'

const staff = { userId: 1, role: 'staff' as const, clientId: null }

function fakePorts(): DemoDataPorts {
  return {
    clients: {
      findByEmails: vi.fn().mockResolvedValue([
        { id: 4, name: 'Acme Cafe' },
        { id: 5, name: 'Bloom Studio' },
      ]),
    },
    settings: { markDemoDataRemoved: vi.fn().mockResolvedValue(undefined) },
    removeClient: vi.fn().mockResolvedValue(undefined),
  }
}

describe('DemoDataService', () => {
  it('removes only clients found by the demo emails, then remembers it', async () => {
    const ports = fakePorts()
    expect(await new DemoDataService(ports, staff).remove()).toBe(2)
    expect(ports.clients.findByEmails).toHaveBeenCalledWith(DEMO_CLIENT_EMAILS)
    expect(ports.removeClient).toHaveBeenCalledWith(4)
    expect(ports.removeClient).toHaveBeenCalledWith(5)
    expect(ports.settings.markDemoDataRemoved).toHaveBeenCalledOnce()
  })

  it('does not remember the removal if deleting a client fails', async () => {
    const ports = fakePorts()
    vi.mocked(ports.removeClient).mockRejectedValueOnce(new Error('db down'))
    await expect(new DemoDataService(ports, staff).remove()).rejects.toThrow('db down')
    expect(ports.settings.markDemoDataRemoved).not.toHaveBeenCalled()
  })

  it('is staff only', async () => {
    await expect(
      new DemoDataService(fakePorts(), { userId: 9, role: 'client', clientId: 4 }).status(),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })
})
