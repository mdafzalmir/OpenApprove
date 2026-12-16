import { addDays, isValidYmd, weekdayOf } from '@/lib/dates'

/** `YYYY-MM` plus or minus whole months. */
export function addMonths(key: string, months: number): string {
  const [y, m] = key.split('-').map(Number) as [number, number]
  const date = new Date(Date.UTC(y, m - 1 + months, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

/** First and last day of a `YYYY-MM` month. */
export function monthBounds(key: string): { from: string; to: string } {
  const from = `${key}-01`
  if (!isValidYmd(from)) throw new RangeError(`Invalid month "${key}"`)
  return { from, to: addDays(`${addMonths(key, 1)}-01`, -1) }
}

export interface MonthGrid {
  month: string
  /** First and last day shown (Monday before the 1st, Sunday after the last day). */
  from: string
  to: string
  /** Rows of 7 days, Monday first. */
  weeks: string[][]
}

/** Calendar grid for a month: whole weeks, Monday first (the usual week in India). */
export function monthGrid(key: string): MonthGrid {
  const { from: first, to: last } = monthBounds(key)
  const from = addDays(first, -((weekdayOf(first) + 6) % 7))
  const to = addDays(last, (7 - weekdayOf(last)) % 7)
  const weeks: string[][] = []
  for (let day = from; day <= to; day = addDays(day, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)))
  }
  return { month: key, from, to, weeks }
}
