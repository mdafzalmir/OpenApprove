import { APP_TIMEZONE, DEFAULT_DATE_OFFSET_DAYS } from '@/lib/constants/app'

/**
 * Date helpers. A "day" is a `YYYY-MM-DD` string in the app time zone.
 * Day values are stored in Postgres as the instant of 00:00 in that zone,
 * which is what the Payload admin date picker produces for a browser in that zone.
 */

const YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MS = 24 * 60 * 60 * 1000

/** True when `value` is a real calendar date in `YYYY-MM-DD` form. */
export function isValidYmd(value: string): boolean {
  const match = YMD_RE.exec(value)
  if (!match) return false
  const [, y, m, d] = match.map(Number) as [number, number, number, number]
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

function parseYmd(ymd: string): { y: number; m: number; d: number } {
  if (!isValidYmd(ymd)) throw new RangeError(`Invalid date "${ymd}", expected YYYY-MM-DD`)
  const [y, m, d] = ymd.split('-').map(Number) as [number, number, number]
  return { y, m, d }
}

function utcDateToYmd(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** Calendar parts of an instant as seen in `timeZone`. */
function zonedParts(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant)
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0)
  return {
    y: get('year'),
    m: get('month'),
    d: get('day'),
    h: get('hour') % 24,
    min: get('minute'),
    s: get('second'),
  }
}

/** Offset of `timeZone` from UTC at `instant`, in milliseconds (IST = +19 800 000). */
function zoneOffsetMs(instant: Date, timeZone: string): number {
  const p = zonedParts(instant, timeZone)
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s)
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000
}

/** Today's date in `timeZone` as `YYYY-MM-DD`. */
export function todayYmd(now: Date = new Date(), timeZone: string = APP_TIMEZONE): string {
  const p = zonedParts(now, timeZone)
  return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`
}

/** Adds (or subtracts) whole calendar days to a `YYYY-MM-DD` value. */
export function addDays(ymd: string, days: number): string {
  const { y, m, d } = parseYmd(ymd)
  return utcDateToYmd(new Date(Date.UTC(y, m - 1, d + days)))
}

/**
 * Smart pre-fill date: today + 2 days in the app time zone (steering 01).
 * @param now injectable clock for tests
 */
export function defaultDateYmd(now: Date = new Date()): string {
  return addDays(todayYmd(now), DEFAULT_DATE_OFFSET_DAYS)
}

/** Converts a day to the ISO instant of 00:00 on that day in `timeZone`. */
export function ymdToIso(ymd: string, timeZone: string = APP_TIMEZONE): string {
  const { y, m, d } = parseYmd(ymd)
  const guess = Date.UTC(y, m - 1, d)
  let instant = guess - zoneOffsetMs(new Date(guess), timeZone)
  // Re-check once in case the zone has a DST change near midnight.
  const corrected = guess - zoneOffsetMs(new Date(instant), timeZone)
  if (corrected !== instant) instant = corrected
  return new Date(instant).toISOString()
}

/** Converts a stored ISO instant to the day it falls on in `timeZone`. */
export function isoToYmd(iso: string | Date, timeZone: string = APP_TIMEZONE): string {
  const instant = typeof iso === 'string' ? new Date(iso) : iso
  if (Number.isNaN(instant.getTime())) throw new RangeError(`Invalid date "${String(iso)}"`)
  return todayYmd(instant, timeZone)
}

/** Day of week for a `YYYY-MM-DD` value: 0 = Sunday … 6 = Saturday. */
export function weekdayOf(ymd: string): number {
  const { y, m, d } = parseYmd(ymd)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

/** Whole days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  const a = parseYmd(from)
  const b = parseYmd(to)
  return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / DAY_MS)
}

/** `YYYY-MM` month key of a day. */
export function monthKey(ymd: string): string {
  parseYmd(ymd)
  return ymd.slice(0, 7)
}

/** Friendly label such as `Thu 17 Dec` (or `Thu 17 Dec 2026` with `withYear`). */
export function formatDay(ymd: string, options: { withYear?: boolean } = {}): string {
  const { y, m, d } = parseYmd(ymd)
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(options.withYear ? { year: 'numeric' } : {}),
  }).format(new Date(Date.UTC(y, m - 1, d)))
}

/** Friendly month label such as `December 2026` for a `YYYY-MM` key. */
export function formatMonth(key: string): string {
  const [y, m] = key.split('-').map(Number) as [number, number]
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(y, m - 1, 1)))
}
