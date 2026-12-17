import { describe, expect, it } from 'vitest'

import { countStatuses, lastMonths, latestWithData, percentChange, sumByMonth } from './aggregate'

const row = (month: string, views: number) => ({
  month,
  reach: views * 2,
  views,
  engagement: 1,
  profileVisits: 0,
  publishedCount: 3,
})

describe('insights aggregation', () => {
  it('lists months oldest first across a year boundary', () => {
    expect(lastMonths('2027-01', 3)).toEqual(['2026-11', '2026-12', '2027-01'])
  })

  it('sums clients per month and fills gaps with zero', () => {
    const series = sumByMonth(
      [row('2026-12', 10), row('2026-12', 5), row('2026-10', 1)],
      ['2026-11', '2026-12'],
    )
    expect(series).toEqual([
      { month: '2026-11', reach: 0, views: 0, engagement: 0, profileVisits: 0, publishedCount: 0 },
      {
        month: '2026-12',
        reach: 30,
        views: 15,
        engagement: 2,
        profileVisits: 0,
        publishedCount: 6,
      },
    ])
  })

  it('computes percent change only when there is a baseline', () => {
    expect(percentChange(150, 100)).toBe(50)
    expect(percentChange(80, 100)).toBe(-20)
    expect(percentChange(10, 0)).toBeNull()
  })

  it('finds the latest month with numbers', () => {
    const series = sumByMonth(
      [row('2026-11', 4), row('2026-10', 2)],
      ['2026-10', '2026-11', '2026-12'],
    )
    const { latest, previous } = latestWithData(series)
    expect(latest?.month).toBe('2026-11')
    expect(previous?.month).toBe('2026-10')
  })

  it('counts every status', () => {
    const counts = countStatuses([
      { status: 'Published' },
      { status: 'Published' },
      { status: 'Draft' },
    ])
    expect(counts.Published).toBe(2)
    expect(counts['In review']).toBe(0)
  })
})
