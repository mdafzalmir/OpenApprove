import { describe, expect, it, vi } from 'vitest'

import { ForbiddenError } from '@/server/errors'

import { InsightsService, type InsightsPorts } from './InsightsService'

const staff = { userId: 1, role: 'staff' as const, clientId: null }

const metric = (clientId: number, month: string, views: number) => ({
  id: 1,
  clientId,
  month,
  reach: views,
  views,
  engagement: 0,
  publishedCount: 0,
  profileVisits: 0,
  source: 'manual' as const,
  syncedAt: null,
})

function fakePorts(): InsightsPorts {
  return {
    posts: {
      statsInRange: vi.fn().mockResolvedValue([
        { id: 1, title: 'A', clientId: 1, status: 'Published', type: 'Reel', date: '2026-12-02' },
        { id: 2, title: 'B', clientId: 1, status: 'In review', type: 'Post', date: '2026-12-20' },
        { id: 3, title: 'C', clientId: 2, status: 'Planned', type: 'Reel', date: '2026-12-21' },
      ]),
      countByStatusPerClient: vi.fn().mockResolvedValue(
        new Map([
          [1, 2],
          [2, 1],
        ]),
      ),
    },
    metrics: {
      inMonths: vi
        .fn()
        .mockResolvedValue([
          metric(1, '2026-11', 100),
          metric(2, '2026-11', 300),
          metric(1, '2026-10', 50),
        ]),
    },
    clients: {
      listOptions: vi.fn().mockResolvedValue([
        { id: 1, name: 'Acme', business: null, status: 'Active' },
        { id: 2, name: 'Bloom', business: null, status: 'Paused' },
      ]),
      get: vi.fn(),
    },
    packages: { get: vi.fn() },
    assetRequests: { countOpenPerClient: vi.fn().mockResolvedValue(new Map([[1, 3]])) },
    tasks: { countOpen: vi.fn().mockResolvedValue({ open: 4, overdue: 1 }) },
  } as unknown as InsightsPorts
}

describe('InsightsService.overview', () => {
  it('adds up all clients and ranks them by views', async () => {
    const o = await new InsightsService(fakePorts(), staff).overview(null, '2026-12-16')
    expect(o.kpis).toMatchObject({
      activeClients: 1,
      totalClients: 2,
      contentThisMonth: 3,
      publishedThisMonth: 1,
      waitingOnClient: 3,
      openRequests: 3,
    })
    expect(o.latest?.month).toBe('2026-11')
    expect(o.latest?.values.views).toBe(400)
    expect(o.latest?.change.views).toBe(700)
    expect(o.clients.map((c) => c.name)).toEqual(['Bloom', 'Acme'])
    expect(o.trend).toHaveLength(6)
  })

  it('is staff only', async () => {
    const client = { userId: 9, role: 'client' as const, clientId: 1 }
    await expect(
      new InsightsService(fakePorts(), client).overview(1, '2026-12-16'),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })
})
