import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { debounce } from './debounce'
import { retry } from './retry'
import { throttle } from './throttle'

describe('debounce', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('runs once with the last arguments after the wait', () => {
    const fn = vi.fn()
    const d = debounce(fn, 300)
    d('a')
    d('b')
    vi.advanceTimersByTime(299)
    expect(fn).not.toHaveBeenCalled()
    d('c')
    vi.advanceTimersByTime(300)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith('c')
  })

  it('supports cancel and flush', () => {
    const fn = vi.fn()
    const d = debounce(fn, 300)
    d(1)
    d.cancel()
    vi.advanceTimersByTime(300)
    expect(fn).not.toHaveBeenCalled()
    d(2)
    expect(d.pending()).toBe(true)
    d.flush()
    expect(fn).toHaveBeenCalledWith(2)
    expect(d.pending()).toBe(false)
  })
})

describe('throttle', () => {
  it('runs the first call and drops calls inside the window', () => {
    let now = 0
    const fn = vi.fn((x: number) => x * 2)
    const t = throttle(fn, 1500, () => now)
    expect(t(1)).toBe(2)
    now = 1000
    expect(t(2)).toBeUndefined()
    now = 1500
    expect(t(3)).toBe(6)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('can be reset', () => {
    const now = 0
    const fn = vi.fn()
    const t = throttle(fn, 1500, () => now)
    t()
    t.reset()
    t()
    expect(fn).toHaveBeenCalledTimes(2)
  })
})

describe('retry', () => {
  const instant = { sleep: () => Promise.resolve(), random: () => 0.5 }

  it('returns the first success', async () => {
    const fn = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue('ok')
    await expect(retry(fn, instant)).resolves.toBe('ok')
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('throws the last error after all attempts', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('down'))
    await expect(retry(fn, { ...instant, attempts: 3 })).rejects.toThrow('down')
    expect(fn).toHaveBeenCalledTimes(3)
  })

  it('stops when shouldRetry says no', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('fatal'))
    await expect(retry(fn, { ...instant, shouldRetry: () => false })).rejects.toThrow('fatal')
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('backs off exponentially with jitter', async () => {
    const delays: number[] = []
    const fn = vi.fn().mockRejectedValue(new Error('x'))
    await retry(fn, {
      attempts: 4,
      baseDelayMs: 100,
      random: () => 1,
      sleep: async (ms) => {
        delays.push(ms)
      },
    }).catch(() => undefined)
    expect(delays).toEqual([100, 200, 400])
  })
})
