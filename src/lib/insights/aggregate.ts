import { addMonths } from '@/lib/calendar/month-grid'
import { POST_STATUSES, type PostStatus } from '@/lib/constants/content'

/** The numbers recorded per client per month. */
export const METRIC_KEYS = [
  'reach',
  'views',
  'engagement',
  'profileVisits',
  'publishedCount',
] as const
export type MetricKey = (typeof METRIC_KEYS)[number]
export type MetricValues = Record<MetricKey, number>

export interface MonthPoint extends MetricValues {
  month: string
}

/** The `n` months ending at `end` (inclusive), oldest first. */
export function lastMonths(end: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => addMonths(end, i - (n - 1)))
}

const zero = (): MetricValues => ({
  reach: 0,
  views: 0,
  engagement: 0,
  profileVisits: 0,
  publishedCount: 0,
})

/** Sums rows (one per client per month) into one point per month; months without rows are zero. */
export function sumByMonth(
  rows: ReadonlyArray<{ month: string } & MetricValues>,
  months: readonly string[],
): MonthPoint[] {
  const byMonth = new Map(months.map((m) => [m, zero()]))
  for (const row of rows) {
    const total = byMonth.get(row.month)
    if (!total) continue
    for (const key of METRIC_KEYS) total[key] += row[key]
  }
  return months.map((month) => ({ month, ...(byMonth.get(month) ?? zero()) }))
}

/** Percent change from `previous` to `current`, rounded; null when there is nothing to compare. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null
  return Math.round(((current - previous) / previous) * 100)
}

/** Count of items per post status, every status present. */
export function countStatuses(
  items: ReadonlyArray<{ status: PostStatus }>,
): Record<PostStatus, number> {
  const counts = Object.fromEntries(POST_STATUSES.map((s) => [s, 0])) as Record<PostStatus, number>
  for (const item of items) counts[item.status] += 1
  return counts
}

/** Latest month that has any number, and the month before it. */
export function latestWithData(series: readonly MonthPoint[]): {
  latest: MonthPoint | null
  previous: MonthPoint | null
} {
  for (let i = series.length - 1; i >= 0; i--) {
    const point = series[i]
    if (point && METRIC_KEYS.some((k) => point[k] > 0))
      return { latest: point, previous: series[i - 1] ?? null }
  }
  return { latest: null, previous: null }
}
