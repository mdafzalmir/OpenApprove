import { describe, expect, it, vi } from 'vitest'

import { InvalidCredentialsError } from '@/server/errors'

import { AuthService, resolveLandingPath, type AuthPort } from './AuthService'

function fakeAuth(outcome: Awaited<ReturnType<AuthPort['login']>>): AuthPort {
  return { login: vi.fn().mockResolvedValue(outcome), logout: vi.fn(), refresh: vi.fn(), hasAnyUser: vi.fn().mockResolvedValue(true), createFirstStaff: vi.fn().mockResolvedValue(false) }
}

describe('resolveLandingPath', () => {
  it('sends each role to its landing tab by default', () => {
    expect(resolveLandingPath('staff')).toBe('/workspace/overview')
    expect(resolveLandingPath('client')).toBe('/workspace/overview')
  })

  it('honours a safe workspace path', () => {
    expect(resolveLandingPath('client', '/workspace/calendar?x=1')).toBe('/workspace/calendar?x=1')
  })

  it('lets only staff continue to /admin', () => {
    expect(resolveLandingPath('staff', '/admin/collections/posts')).toBe('/admin/collections/posts')
    expect(resolveLandingPath('client', '/admin')).toBe('/workspace/overview')
  })

  it('blocks open redirects', () => {
    for (const bad of ['//evil.com', 'https://evil.com', '/\\evil.com', '/login']) {
      expect(resolveLandingPath('staff', bad)).toBe('/workspace/overview')
    }
  })
})

describe('AuthService.login', () => {
  it('normalises the email and returns the role', async () => {
    const port = fakeAuth({ kind: 'ok', userId: 1, role: 'client' })
    await expect(new AuthService(port).login('  Client@Example.COM ', 'pw')).resolves.toEqual({
      userId: 1,
      role: 'client',
    })
    expect(port.login).toHaveBeenCalledWith('client@example.com', 'pw')
  })

  it('maps wrong credentials to a generic message', async () => {
    await expect(
      new AuthService(fakeAuth({ kind: 'invalid' })).login('a@b.co', 'x'),
    ).rejects.toBeInstanceOf(InvalidCredentialsError)
  })

  it('explains a locked account', async () => {
    await expect(
      new AuthService(fakeAuth({ kind: 'locked' })).login('a@b.co', 'x'),
    ).rejects.toThrow(/locked/)
  })
})
