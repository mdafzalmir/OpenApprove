import { describe, expect, it } from 'vitest'

import { addMonths, monthBounds, monthGrid } from './month-grid'

describe('addMonths / monthBounds', () => {
  it('moves across years', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2026-01', -1)).toBe('2025-12')
  })

  it('knows month lengths', () => {
    expect(monthBounds('2028-02')).toEqual({ from: '2028-02-01', to: '2028-02-29' })
    expect(() => monthBounds('2026-13')).toThrow(RangeError)
  })
})

describe('monthGrid', () => {
  it('starts on Monday and ends on Sunday', () => {
    const grid = monthGrid('2026-12')
    expect(grid.from).toBe('2026-11-30')
    expect(grid.to).toBe('2027-01-03')
    expect(grid.weeks).toHaveLength(5)
    expect(grid.weeks.every((w) => w.length === 7)).toBe(true)
  })

  it('does not pad a month that already starts on Monday', () => {
    expect(monthGrid('2027-02').from).toBe('2027-02-01')
  })
})
