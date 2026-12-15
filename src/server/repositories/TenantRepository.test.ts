import type { Where } from 'payload'
import { describe, expect, it } from 'vitest'

import { NotFoundError } from '@/server/errors'
import type { RequestContext } from '@/server/modules/context'

import { TenantRepository } from './TenantRepository'

class Probe extends TenantRepository {
  where(where?: Where, requested?: number | null) {
    return this.scope(where, requested)
  }
  check(client: unknown) {
    this.assertInScope(client)
  }
}

const ctx = (role: 'staff' | 'client', clientId: number | null) =>
  ({ role, clientId, userId: 1, user: {}, payload: {} }) as unknown as RequestContext

describe('TenantRepository scoping', () => {
  it('forces client users to their own client, ignoring the requested id', () => {
    const repo = new Probe(ctx('client', 7))
    expect(repo.where({}, 99)).toEqual({ client: { equals: 7 } })
    expect(repo.where({ status: { equals: 'Open' } }, 99)).toEqual({
      and: [{ status: { equals: 'Open' } }, { client: { equals: 7 } }],
    })
  })

  it('lets staff narrow to a client or see all', () => {
    const repo = new Probe(ctx('staff', null))
    expect(repo.where({}, 3)).toEqual({ client: { equals: 3 } })
    expect(repo.where({ status: { equals: 'Open' } })).toEqual({ status: { equals: 'Open' } })
  })

  it('treats out-of-tenant documents as not found', () => {
    const repo = new Probe(ctx('client', 7))
    expect(() => repo.check(7)).not.toThrow()
    expect(() => repo.check({ id: 7 })).not.toThrow()
    expect(() => repo.check(8)).toThrow(NotFoundError)
    expect(() => new Probe(ctx('staff', null)).check(8)).not.toThrow()
  })
})
