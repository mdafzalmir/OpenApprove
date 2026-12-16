import { randomInt } from 'node:crypto'

import { TEMP_PASSWORD_LENGTH } from '@/lib/constants/app'

/** No 0/O, 1/l/I: easy to read aloud or type from a WhatsApp message. */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/**
 * Random temporary password for a new or reset login, from a cryptographically secure source.
 * Always contains at least one letter and one digit.
 */
export function generateTempPassword(length: number = TEMP_PASSWORD_LENGTH): string {
  if (length < 8) throw new RangeError('Temporary passwords need at least 8 characters')
  for (;;) {
    let out = ''
    for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)]
    if (/\d/.test(out) && /[a-z]/i.test(out)) return out
  }
}
