import { describe, expect, it } from 'vitest'

import { parseClientId, resolveSelectedClientId } from './selection'

describe('client selection', () => {
  const ids = [1, 2, 3]

  it('parses only positive integer ids', () => {
    expect(parseClientId('12')).toBe(12)
    expect(parseClientId('0')).toBeNull()
    expect(parseClientId('-1')).toBeNull()
    expect(parseClientId('1e3')).toBeNull()
    expect(parseClientId(undefined)).toBeNull()
  })

  it('prefers the URL, then the cookie', () => {
    expect(resolveSelectedClientId(ids, '2', '3')).toBe(2)
    expect(resolveSelectedClientId(ids, null, '3')).toBe(3)
  })

  it('treats ?client=all as an explicit "All clients"', () => {
    expect(resolveSelectedClientId(ids, 'all', '3')).toBeNull()
  })

  it('ignores ids the user cannot see', () => {
    expect(resolveSelectedClientId(ids, '99', '3')).toBeNull()
    expect(resolveSelectedClientId(ids, null, '99')).toBeNull()
  })
})
