import { describe, expect, it } from 'vitest'

import { weekdayOf } from '@/lib/dates'

import { makeDefaultCalendar } from './make-default-calendar'

const foundation = { reel: 2, post: 4, carousel: 2, story: 0 }

describe('makeDefaultCalendar', () => {
  it('creates one item per deliverable with readable titles', () => {
    const items = makeDefaultCalendar({
      clientId: 1,
      startDate: '2026-12-15',
      deliverables: foundation,
    })
    expect(items).toHaveLength(8)
    expect(items.filter((i) => i.type === 'Reel').map((i) => i.title)).toEqual([
      'Reel 1 of 2',
      'Reel 2 of 2',
    ])
    expect(items.filter((i) => i.type === 'Story')).toHaveLength(0)
  })

  it('is deterministic', () => {
    const input = { clientId: 'abc', startDate: '2026-12-15', deliverables: foundation }
    expect(makeDefaultCalendar(input)).toEqual(makeDefaultCalendar(input))
  })

  it('only uses weekdays inside the 30-day window, in date order', () => {
    const items = makeDefaultCalendar({
      clientId: 7,
      startDate: '2026-12-15',
      deliverables: foundation,
    })
    for (const item of items) {
      expect([0, 6]).not.toContain(weekdayOf(item.date))
      expect(item.date >= '2026-12-15' && item.date < '2027-01-14').toBe(true)
    }
    const dates = items.map((i) => i.date)
    expect([...dates].sort()).toEqual(dates)
  })

  it('spreads items so no two share a day when there is room', () => {
    const items = makeDefaultCalendar({
      clientId: 3,
      startDate: '2026-12-15',
      deliverables: foundation,
    })
    expect(new Set(items.map((i) => i.date)).size).toBe(items.length)
  })

  it('interleaves types instead of clustering them', () => {
    const items = makeDefaultCalendar({
      clientId: 1,
      startDate: '2026-12-15',
      deliverables: { reel: 4, post: 4, carousel: 0, story: 0 },
    })
    expect(items.map((i) => i.type)).toEqual([
      'Reel',
      'Post',
      'Reel',
      'Post',
      'Reel',
      'Post',
      'Reel',
      'Post',
    ])
  })

  it('shares days when there are more items than weekdays', () => {
    const items = makeDefaultCalendar({
      clientId: 1,
      startDate: '2026-12-15',
      deliverables: { reel: 8, post: 8, carousel: 4, story: 12 },
    })
    expect(items).toHaveLength(32)
    expect(new Set(items.map((i) => i.date)).size).toBeLessThanOrEqual(22)
  })

  it('returns nothing for an empty package', () => {
    expect(
      makeDefaultCalendar({
        clientId: 1,
        startDate: '2026-12-15',
        deliverables: { reel: 0, post: 0, carousel: 0, story: 0 },
      }),
    ).toEqual([])
  })
})
