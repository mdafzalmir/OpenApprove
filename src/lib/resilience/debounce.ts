export interface Debounced<A extends unknown[]> {
  (...args: A): void
  /** Drops a pending call. */
  cancel(): void
  /** Runs a pending call immediately. */
  flush(): void
  /** True when a call is waiting. */
  pending(): boolean
}

/**
 * Trailing-edge debounce: runs `fn` once, `waitMs` after the last call, with the last arguments.
 * Used for search inputs, draft autosave and validation.
 */
export function debounce<A extends unknown[]>(
  fn: (...args: A) => void,
  waitMs: number,
): Debounced<A> {
  let timer: ReturnType<typeof setTimeout> | undefined
  let lastArgs: A | undefined

  const run = () => {
    timer = undefined
    const args = lastArgs
    lastArgs = undefined
    if (args) fn(...args)
  }

  const debounced = ((...args: A) => {
    lastArgs = args
    if (timer) clearTimeout(timer)
    timer = setTimeout(run, waitMs)
  }) as Debounced<A>

  debounced.cancel = () => {
    if (timer) clearTimeout(timer)
    timer = undefined
    lastArgs = undefined
  }
  debounced.flush = () => {
    if (!timer) return
    clearTimeout(timer)
    run()
  }
  debounced.pending = () => timer !== undefined

  return debounced
}
