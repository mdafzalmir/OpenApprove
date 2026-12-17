export interface RetryOptions {
  /** Total attempts including the first. Default 3. */
  attempts?: number
  /** Base delay for exponential backoff. Default 400ms. */
  baseDelayMs?: number
  /** Upper bound for one delay. Default 4000ms. */
  maxDelayMs?: number
  /** Return false to stop retrying for this error. Default: always retry. */
  shouldRetry?: (error: unknown, attempt: number) => boolean
  /** Injectable for tests. */
  sleep?: (ms: number) => Promise<void>
  /** Injectable for tests; returns [0, 1). */
  random?: () => number
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Runs `fn`, retrying failures with exponential backoff and full jitter.
 * @throws the last error when all attempts fail or `shouldRetry` returns false
 */
export async function retry<T>(
  fn: (attempt: number) => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const {
    attempts = 3,
    baseDelayMs = 400,
    maxDelayMs = 4000,
    shouldRetry = () => true,
    sleep = defaultSleep,
    random = Math.random,
  } = options

  let lastError: unknown
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn(attempt)
    } catch (error) {
      lastError = error
      if (attempt === attempts || !shouldRetry(error, attempt)) break
      const cap = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1))
      await sleep(Math.round(random() * cap))
    }
  }
  throw lastError
}
