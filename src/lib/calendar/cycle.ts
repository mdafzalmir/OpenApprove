import {
  CONTENT_TYPES,
  CYCLE_DAYS,
  DELIVERABLE_KEYS,
  type ContentType,
  type Deliverables,
} from '@/lib/constants/content'
import { addDays, daysBetween } from '@/lib/dates'

/** Fallback content type when the package needs nothing more this cycle (steering 01). */
export const FALLBACK_CONTENT_TYPE: ContentType = 'Reel'

/**
 * The delivery cycle containing `today`. Cycles are back-to-back windows of `days`
 * starting on the client's start date; before the start date, the first cycle is returned.
 */
export function currentCycle(
  startYmd: string,
  todayYmd: string,
  days: number = CYCLE_DAYS,
): { from: string; to: string } {
  const elapsed = daysBetween(startYmd, todayYmd)
  const index = elapsed < 0 ? 0 : Math.floor(elapsed / days)
  const from = addDays(startYmd, index * days)
  return { from, to: addDays(from, days - 1) }
}

/**
 * Smart default for "+ Add content": the type with the most deliverables still missing
 * this cycle. Ties keep the CONTENT_TYPES order; nothing missing gives the fallback.
 */
export function nextNeededType(
  deliverables: Deliverables,
  planned: Partial<Record<ContentType, number>>,
): ContentType {
  let best: ContentType = FALLBACK_CONTENT_TYPE
  let bestMissing = 0
  for (const type of CONTENT_TYPES) {
    const missing = (deliverables[DELIVERABLE_KEYS[type]] ?? 0) - (planned[type] ?? 0)
    if (missing > bestMissing) {
      best = type
      bestMissing = missing
    }
  }
  return best
}
