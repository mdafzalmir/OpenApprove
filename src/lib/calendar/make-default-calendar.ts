import {
  CONTENT_TYPES,
  CYCLE_DAYS,
  DELIVERABLE_KEYS,
  type ContentType,
  type Deliverables,
} from '@/lib/constants/content'
import { addDays, weekdayOf } from '@/lib/dates'

export interface DefaultCalendarInput {
  /** Used only as a seed so different clients get slightly different posting days. */
  clientId: string | number
  /** First day of the cycle, `YYYY-MM-DD`. */
  startDate: string
  /** Monthly counts per content type, taken from the client's package. */
  deliverables: Deliverables
  /** Length of the window. Defaults to one 30-day cycle. */
  days?: number
}

export interface CalendarItem {
  date: string
  type: ContentType
  /** 1-based position among items of the same type, e.g. 2 in "Reel 2 of 4". */
  sequence: number
  title: string
}

/** FNV-1a 32-bit hash: tiny, stable and good enough for a seed. */
function hash(value: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Mon–Fri days in `[startDate, startDate + days)`. */
function weekdaySlots(startDate: string, days: number): string[] {
  const slots: string[] = []
  for (let i = 0; i < days; i++) {
    const day = addDays(startDate, i)
    const wd = weekdayOf(day)
    if (wd !== 0 && wd !== 6) slots.push(day)
  }
  return slots
}

/**
 * Orders items so each content type is spread evenly through the sequence
 * (types interleave instead of clustering). Ties keep the CONTENT_TYPES order,
 * which gives the Reel, Post, Carousel, Story rotation.
 */
function interleave(deliverables: Deliverables): Array<{ type: ContentType; sequence: number }> {
  const entries: Array<{ type: ContentType; sequence: number; position: number; rank: number }> = []
  CONTENT_TYPES.forEach((type, rank) => {
    const count = Math.max(0, Math.floor(deliverables[DELIVERABLE_KEYS[type]] ?? 0))
    for (let k = 0; k < count; k++) {
      entries.push({ type, sequence: k + 1, position: (k + 0.5) / count, rank })
    }
  })
  entries.sort((a, b) => a.position - b.position || a.rank - b.rank)
  return entries.map(({ type, sequence }) => ({ type, sequence }))
}

/**
 * Builds the default content calendar for a new client.
 *
 * Pure and deterministic: the same input always returns the same items. Items are spread
 * across weekdays of the window as evenly as possible; when there are more items than
 * weekdays, several items share a day.
 */
export function makeDefaultCalendar(input: DefaultCalendarInput): CalendarItem[] {
  const days = input.days ?? CYCLE_DAYS
  const slots = weekdaySlots(input.startDate, days)
  const order = interleave(input.deliverables)
  if (slots.length === 0 || order.length === 0) return []

  const totals = Object.fromEntries(
    CONTENT_TYPES.map((t) => [
      t,
      Math.max(0, Math.floor(input.deliverables[DELIVERABLE_KEYS[t]] ?? 0)),
    ]),
  ) as Record<ContentType, number>

  const n = order.length
  const s = slots.length
  // Shift within the gap between items so clients do not all post on the same weekdays.
  const gap = Math.floor(s / n)
  const offset = gap > 1 ? hash(String(input.clientId)) % gap : 0

  return order.map(({ type, sequence }, i) => {
    const slotIndex = Math.min(s - 1, Math.floor((i * s) / n) + offset)
    return {
      date: slots[slotIndex] as string,
      type,
      sequence,
      title: `${type} ${sequence} of ${totals[type]}`,
    }
  })
}
