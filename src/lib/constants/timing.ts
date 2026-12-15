/** Client-side debounce and throttle timings in milliseconds (steering 04). */
export const TIMING = {
  /** Search inputs and the client switcher filter. */
  searchDebounceMs: 300,
  /** Local draft autosave for captions, notes and feedback. */
  draftDebounceMs: 800,
  /** Live form validation. */
  validationDebounceMs: 400,
  /** Approve, Ask for changes, status quick-actions, Sync Meta, upload start. */
  actionThrottleMs: 1500,
} as const
