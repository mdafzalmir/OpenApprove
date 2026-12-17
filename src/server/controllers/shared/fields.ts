import { z } from 'zod'

import { isValidYmd } from '@/lib/dates'

/**
 * Reusable zod pieces for controller schemas. Form values arrive as strings, so these
 * trim, cap length and coerce. Empty optional text becomes null.
 */

/** Positive integer id (Payload uses serial ids). */
export const zId = z.coerce.number().int().positive().max(2_147_483_647)

/** Id picked in a form; `message` is shown when nothing was picked. */
export const zPickedId = (message: string) =>
  z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? undefined : v),
    z.coerce.number({ error: message }).int().positive(message),
  )

/** Optional id: empty string → null. */
export const zOptionalId = z.preprocess(
  (v) => (v === '' || v === undefined || v === null ? null : v),
  zId.nullable(),
)

/** Required trimmed text. */
export const zText = (max: number, label = 'This field') =>
  z
    .string()
    .trim()
    .min(1, `${label} is required.`)
    .max(max, `${label} can be at most ${max} characters.`)

/** Optional trimmed text: empty → null. */
export const zOptionalText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === 'string' ? (v.trim() === '' ? null : v.trim()) : (v ?? null)),
    z.string().max(max, `Use at most ${max} characters.`).nullable(),
  )

/** Optional email: empty → null. */
export const zOptionalEmail = z.preprocess(
  (v) => (typeof v === 'string' ? (v.trim() === '' ? null : v.trim().toLowerCase()) : (v ?? null)),
  z.email('Enter a valid email address.').max(254).nullable(),
)

export const zEmail = z.email('Enter a valid email address.').trim().toLowerCase().max(254)

/** `YYYY-MM-DD` calendar day. */
export const zYmd = z.string().trim().refine(isValidYmd, 'Pick a date.')

/** `YYYY-MM` month. */
export const zMonth = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Pick a month.')

/** Checkbox: present ("on"/"true") → true, missing → false. */
export const zCheckbox = z.preprocess((v) => v === 'on' || v === 'true' || v === true, z.boolean())

/** Whole number in a range; empty → 0. */
export const zCount = (max: number) =>
  z.preprocess(
    (v) => (v === '' || v === undefined || v === null ? 0 : v),
    z.coerce.number().int().min(0).max(max),
  )

/** Search text from the URL: trimmed and cut (never rejected). */
export const zSearch = (max: number) =>
  z.preprocess(
    (v) => (typeof v === 'string' ? v.trim().slice(0, max) : undefined),
    z.string().optional(),
  )

/** Page number from the URL; anything invalid → 1. */
export const zPage = z.preprocess((v) => {
  const n = typeof v === 'string' ? Number(v) : NaN
  return Number.isInteger(n) && n > 0 && n < 100_000 ? n : 1
}, z.number())

/** Optional enum from the URL; unknown values are ignored instead of failing. */
export const zOptionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(
    (v) => (typeof v === 'string' && (values as readonly string[]).includes(v) ? v : undefined),
    z.enum(values).optional(),
  )

/**
 * FormData → plain object for zod. `File` entries are dropped (files never go through actions).
 * @param arrays field names that may repeat (checkbox groups)
 */
export function formObject(
  formData: FormData,
  arrays: readonly string[] = [],
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of formData.entries()) {
    if (typeof value !== 'string' || key.startsWith('$ACTION')) continue
    if (arrays.includes(key)) {
      const list = (out[key] as string[] | undefined) ?? []
      list.push(value)
      out[key] = list
    } else {
      out[key] = value
    }
  }
  for (const key of arrays) out[key] ??= []
  return out
}
