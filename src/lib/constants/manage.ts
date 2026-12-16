/**
 * Staff management inside the workspace tabs. Change list behavior here.
 */

/** Rows per page in management lists. */
export const MANAGE_PAGE_SIZE = 25

/** Longest search text accepted from the URL. Longer input is cut, never rejected. */
export const SEARCH_MAX_LENGTH = 100

/** Posts created in parallel while seeding a new client's calendar (keeps the DB pool free). */
export const CALENDAR_SEED_CONCURRENCY = 4

/** Shortest password staff may type for a login (generated ones use TEMP_PASSWORD_LENGTH). */
export const MIN_PASSWORD_LENGTH = 10

/** Comments loaded in a post's thread (newest first). */
export const COMMENT_THREAD_LIMIT = 50

/** Sections of the staff Files tab: files asked from the client, and files shared with them. */
export const FILE_SECTIONS = ['requests', 'shared'] as const
export type FileSection = (typeof FILE_SECTIONS)[number]


/** Most creative links (Drive, YouTube, Instagram...) one post can have. */
export const MAX_CREATIVE_LINKS = 10
