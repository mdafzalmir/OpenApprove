import { describe, expect, it } from 'vitest'

import { currentCycle, nextNeededType } from './cycle'

describe('currentCycle', () => {
  it('returns the 30-day window that contains today', () => {
    expect(currentCycle('2026-11-01', '2026-11-15')).toEqual({
      from: '2026-11-01',
      to: '2026-11-30',
    })
    expect(currentCycle('2026-11-01', '2026-12-01')).toEqual({
      from: '2026-12-01',
      to: '2026-12-30',
    })
  })

  it('uses the first cycle before the start date', () => {
    expect(currentCycle('2026-12-20', '2026-12-16')).toEqual({
      from: '2026-12-20',
      to: '2027-01-18',
    })
  })
})

describe('nextNeededType', () => {
  const pkg = { reel: 2, post: 4, carousel: 2, story: 0 }

  it('picks the type with the most missing items', () => {
    expect(nextNeededType(pkg, {})).toBe('Post')
    expect(nextNeededType(pkg, { Post: 3 })).toBe('Reel')
  })

  it('falls back to Reel when everything is planned', () => {
    expect(nextNeededType(pkg, { Reel: 2, Post: 4, Carousel: 2 })).toBe('Reel')
  })
})
