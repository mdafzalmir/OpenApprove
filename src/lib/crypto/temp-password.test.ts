import { describe, expect, it } from 'vitest'

import { generateTempPassword } from './temp-password'

describe('generateTempPassword', () => {
  it('has the requested length, a letter, a digit and no look-alike characters', () => {
    for (let i = 0; i < 50; i++) {
      const pw = generateTempPassword(12)
      expect(pw).toHaveLength(12)
      expect(pw).toMatch(/\d/)
      expect(pw).toMatch(/[a-z]/i)
      expect(pw).not.toMatch(/[0O1lI]/)
    }
  })

  it('rejects lengths that are too short', () => {
    expect(() => generateTempPassword(4)).toThrow(RangeError)
  })
})
