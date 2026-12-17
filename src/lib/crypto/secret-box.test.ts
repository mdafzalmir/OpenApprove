import { randomBytes } from 'node:crypto'
import { describe, expect, it } from 'vitest'

import {
  decryptSecret,
  encryptSecret,
  isEncryptedSecret,
  parseEncryptionKey,
  secretHint,
} from './secret-box'

const key = randomBytes(32)

describe('secret-box', () => {
  it('round-trips a secret', () => {
    const encrypted = encryptSecret('EAAG-token-123456', key, 'client:1')
    expect(isEncryptedSecret(encrypted)).toBe(true)
    expect(encrypted).not.toContain('EAAG')
    expect(decryptSecret(encrypted, key, 'client:1')).toBe('EAAG-token-123456')
  })

  it('uses a fresh IV every time', () => {
    expect(encryptSecret('same', key, 'c')).not.toBe(encryptSecret('same', key, 'c'))
  })

  it('rejects a ciphertext moved to another client', () => {
    const encrypted = encryptSecret('secret', key, 'client:1')
    expect(() => decryptSecret(encrypted, key, 'client:2')).toThrow()
  })

  it('rejects a wrong key or tampered data', () => {
    const encrypted = encryptSecret('secret', key, 'c')
    expect(() => decryptSecret(encrypted, randomBytes(32), 'c')).toThrow()
    const parts = encrypted.split('.')
    parts[3] = Buffer.from('tampered').toString('base64url')
    expect(() => decryptSecret(parts.join('.'), key, 'c')).toThrow()
  })

  it('validates the key length', () => {
    expect(() => parseEncryptionKey(undefined)).toThrow(/not set/)
    expect(() => parseEncryptionKey(Buffer.alloc(16).toString('base64'))).toThrow(/32 bytes/)
    expect(parseEncryptionKey(key.toString('base64')).equals(key)).toBe(true)
  })

  it('hints only the last 4 characters of long secrets', () => {
    expect(secretHint('EAAGabcdefgh1234')).toBe('••••1234')
    expect(secretHint('short')).toBe('••••')
  })
})
