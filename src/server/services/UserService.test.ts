import { describe, expect, it, vi } from 'vitest'

import type { UserDTO } from '@/server/dto'
import { ConflictError } from '@/server/errors'

import { UserService } from './UserService'

const staff = { userId: 1, role: 'staff' as const, clientId: null }

function user(id: number, role: UserDTO['role']): UserDTO {
  return {
    id,
    role,
    name: null,
    email: `u${id}@x.test`,
    clientId: null,
    createdAt: '',
    mustChangePassword: false,
    isSelf: id === 1,
  }
}

function fakeUsers(staffCount: number) {
  return {
    list: vi.fn(),
    get: vi.fn((id: number) => Promise.resolve(user(id, id === 3 ? 'client' : 'staff'))),
    findByEmail: vi.fn().mockResolvedValue(null),
    countStaff: vi.fn().mockResolvedValue(staffCount),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn().mockResolvedValue(undefined),
    loginsForClients: vi.fn().mockResolvedValue(new Map()),
  }
}

describe('UserService.remove', () => {
  it('never deletes your own account', async () => {
    await expect(new UserService(fakeUsers(3), staff).remove(1)).rejects.toBeInstanceOf(
      ConflictError,
    )
  })

  it('keeps the last staff account', async () => {
    await expect(new UserService(fakeUsers(1), staff).remove(2)).rejects.toBeInstanceOf(
      ConflictError,
    )
  })

  it('deletes other accounts', async () => {
    const users = fakeUsers(2)
    await new UserService(users, staff).remove(3)
    expect(users.delete).toHaveBeenCalledWith(3)
  })
})

describe('UserService.createStaff', () => {
  it('generates a password when none is typed', async () => {
    const users = fakeUsers(1)
    const creds = await new UserService(users, staff).createStaff({
      name: 'Ana',
      email: ' Ana@X.test',
      password: null,
    })
    expect(creds.email).toBe('ana@x.test')
    expect(creds.tempPassword).toHaveLength(12)
    expect(users.create).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'staff', password: creds.tempPassword }),
    )
  })
})
