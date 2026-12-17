/**
 * App-wide constants. Change behavior here, not in components.
 * See .kiro/steering/05-open-source-standards.md.
 */

/** Product name used when no agency name is configured in Settings. */
export const APP_NAME = 'SMM Portal'

/** Neutral agency name default. Real names are set in /admin -> Settings. */
export const DEFAULT_AGENCY_NAME = 'Your Agency'

/**
 * IANA time zone used for every date shown or pre-filled in the app.
 * All "today" calculations use this zone, never the server's.
 */
export const APP_TIMEZONE = 'Asia/Kolkata'

/** Smart pre-fill: new dates and deadlines default to today + this many days. */
export const DEFAULT_DATE_OFFSET_DAYS = 2

/** Polite default instructions for content sent for approval. Editable in Settings. */
export const DEFAULT_CLIENT_INSTRUCTIONS = 'Please review the creative and approve or share edits.'

/** Width (px) where the sidebar replaces the mobile bottom bar. Mirrors `--breakpoint-nav`. */
export const NAV_BREAKPOINT_PX = 900

/** Session length in seconds (Payload `tokenExpiration`). */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30

/** The workspace refreshes the session token at most this often while open. */
export const SESSION_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000

/** Cookie names (all non-sensitive UI state except Payload's own auth cookie). */
export const COOKIES = {
  /** Payload's auth cookie: `${cookiePrefix}-token`. */
  session: 'payload-token',
  /** Last client selected in the staff client switcher. */
  selectedClient: 'smm_client',
  /** shadcn sidebar expanded/collapsed state. */
  sidebar: 'sidebar_state',
} as const

/**
 * Ready-made message for "Forgot your password?" on the login page (sent on WhatsApp or by
 * email). It includes the login email so staff can find the client and press Reset password.
 */
export function passwordHelpMessage(agencyName: string, email: string): string {
  return `Hi ${agencyName}, I have forgotten my password for the client portal. Please reset it for me.\n\nMy login email: ${email}`
}

/** Length of generated temporary passwords for new client logins. */
export const TEMP_PASSWORD_LENGTH = 12
