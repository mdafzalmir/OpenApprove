import { describe, expect, it } from 'vitest'

import {
  addDays,
  daysBetween,
  defaultDateYmd,
  formatDay,
  formatMonth,
  isoToYmd,
  isValidYmd,
  monthKey,
  todayYmd,
  weekdayOf,
  ymdToIso,
} from './index'

describe('dates', () => {
  it('validates YYYY-MM-DD strictly', () => {
    expect(isValidYmd('2026-12-15')).toBe(true)
    expect(isValidYmd('2026-02-29')).toBe(false)
    expect(isValidYmd('2028-02-29')).toBe(true)
    expect(isValidYmd('2026-1-5')).toBe(false)
    expect(isValidYmd('nope')).toBe(false)
  })

  it('computes today in IST, not UTC', () => {
    // 20:00 UTC on 15 Dec is 01:30 on 16 Dec in India.
    expect(todayYmd(new Date('2026-12-15T20:00:00Z'))).toBe('2026-12-16')
    expect(todayYmd(new Date('2026-12-15T10:00:00Z'))).toBe('2026-12-15')
  })

  it('pre-fills today + 2 days', () => {
    expect(defaultDateYmd(new Date('2026-12-15T10:00:00Z'))).toBe('2026-12-17')
    // Crosses month and year boundaries.
    expect(defaultDateYmd(new Date('2026-12-30T12:00:00Z'))).toBe('2027-01-01')
  })

  it('adds days across months and leap years', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('round-trips a day through the stored ISO instant', () => {
    const iso = ymdToIso('2026-12-17')
    expect(iso).toBe('2026-12-16T18:30:00.000Z')
    expect(isoToYmd(iso)).toBe('2026-12-17')
  })

  it('handles other zones', () => {
    expect(ymdToIso('2026-07-01', 'UTC')).toBe('2026-07-01T00:00:00.000Z')
    expect(ymdToIso('2026-07-01', 'America/New_York')).toBe('2026-07-01T04:00:00.000Z')
  })

  it('reports weekday, distance and month', () => {
    expect(weekdayOf('2026-12-15')).toBe(2) // Tuesday
    expect(daysBetween('2026-12-15', '2027-01-14')).toBe(30)
    expect(monthKey('2026-12-15')).toBe('2026-12')
  })

  it('formats labels', () => {
    expect(formatDay('2026-12-17')).toBe('Thu 17 Dec')
    expect(formatMonth('2026-12')).toBe('December 2026')
  })

  it('throws on invalid input', () => {
    expect(() => addDays('2026-13-01', 1)).toThrow(RangeError)
    expect(() => isoToYmd('garbage')).toThrow(RangeError)
  })
})
