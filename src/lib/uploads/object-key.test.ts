import { describe, expect, it } from 'vitest'

import { buildObjectKey, parseObjectKey, slugifyFileName } from './object-key'

const fixed = () => 0 // always the first alphabet letter: "a"

describe('slugifyFileName', () => {
  it('keeps a safe slug and lower-case extension', () => {
    expect(slugifyFileName('Café Menu (Final).PNG')).toEqual({
      slug: 'cafe-menu-final',
      ext: 'png',
    })
    expect(slugifyFileName('.env')).toEqual({ slug: 'env', ext: '' })
    expect(slugifyFileName('***.pdf')).toEqual({ slug: 'file', ext: 'pdf' })
  })
})

describe('buildObjectKey / parseObjectKey', () => {
  it('round-trips a key and binds it to the client', () => {
    const built = buildObjectKey({
      collection: 'media',
      clientId: 42,
      fileName: 'Logo.png',
      now: new Date('2026-12-16T10:00:00Z'),
      random: fixed,
    })
    expect(built.key).toBe('media/42/20261216-aaaaaaaaaaaa-logo.png')
    expect(parseObjectKey(built.key)).toEqual({
      collection: 'media',
      clientId: 42,
      prefix: 'media/42',
      filename: '20261216-aaaaaaaaaaaa-logo.png',
    })
  })

  it('rejects keys that were not built by the app', () => {
    expect(parseObjectKey('media/42/../../secret.png')).toBeNull()
    expect(parseObjectKey('other/42/20261216-aaaaaaaaaaaa-logo.png')).toBeNull()
    expect(parseObjectKey('media/0/20261216-aaaaaaaaaaaa-logo.png')).toBeNull()
    expect(parseObjectKey('media/42/logo.png')).toBeNull()
  })
})
