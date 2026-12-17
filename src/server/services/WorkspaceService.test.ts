import { describe, expect, it, vi } from 'vitest'

import type { ClientOptionDTO, SessionDTO } from '@/server/dto'

import { WorkspaceService, type WorkspacePorts } from './WorkspaceService'

const clients: ClientOptionDTO[] = [
  { id: 1, name: 'Acme Cafe', business: null, status: 'Active' },
  { id: 2, name: 'Bloom Studio', business: null, status: 'Onboarding' },
]

function ports(visible: ClientOptionDTO[] = clients): WorkspacePorts {
  return {
    settings: {
      get: vi.fn().mockResolvedValue({
        agencyName: 'Demo Agency',
        tagline: null,
        contactPhone: null,
        contactWhatsApp: null,
        contactEmail: null,
        defaultInstructions: 'x',
      }),
    },
    clients: { listOptions: vi.fn().mockResolvedValue(visible) },
    packages: { listOptions: vi.fn().mockResolvedValue([]) },
    posts: {
      countByStatusPerClient: vi.fn().mockResolvedValue(
        new Map([
          [1, 2],
          [2, 1],
        ]),
      ),
    },
    assetRequests: { countOpenPerClient: vi.fn().mockResolvedValue(new Map([[2, 4]])) },
  }
}

const staff = { userId: 9, role: 'staff' as const, clientId: null }
const client = { userId: 5, role: 'client' as const, clientId: 2 }
const staffSession: SessionDTO = {
  ...staff,
  name: 'Sam',
  email: 's@x.co',
  mustChangePassword: false,
}
const clientSession: SessionDTO = {
  ...client,
  name: 'Cy',
  email: 'c@x.co',
  mustChangePassword: false,
}

describe('WorkspaceService.getShell', () => {
  it('returns badges per client and in total', async () => {
    const p = ports()
    const shell = await new WorkspaceService(p, staff).getShell(staffSession, '1')
    expect(p.posts.countByStatusPerClient).toHaveBeenCalledWith('Revision requested')
    expect(shell.badges.byClient[1]).toEqual({ approvals: 2, requests: 0 })
    expect(shell.badges.byClient[2]).toEqual({ approvals: 1, requests: 4 })
    expect(shell.badges.all).toEqual({ approvals: 3, requests: 4 })
    expect(shell.rememberedClient).toBe('1')
  })

  it('counts "In review" for client users and ignores the cookie', async () => {
    const p = ports([clients[1]!])
    const shell = await new WorkspaceService(p, client).getShell(clientSession, '1')
    expect(p.posts.countByStatusPerClient).toHaveBeenCalledWith('In review')
    expect(shell.rememberedClient).toBeNull()
  })
})

describe('WorkspaceService.getView', () => {
  it('staff: URL beats cookie, unknown ids mean "All clients"', async () => {
    const svc = new WorkspaceService(ports(), staff)
    expect((await svc.getView(staffSession, '2', '1')).selectedClient?.id).toBe(2)
    expect((await svc.getView(staffSession, null, '1')).selectedClient?.id).toBe(1)
    expect((await svc.getView(staffSession, '999', null)).selectedClient).toBeNull()
    expect((await svc.getView(staffSession, 'all', '1')).selectedClient).toBeNull()
  })

  it('client: always their own client whatever the URL says', async () => {
    const svc = new WorkspaceService(ports([clients[1]!]), client)
    expect((await svc.getView(clientSession, '1', '1')).selectedClient?.id).toBe(2)
  })
})
