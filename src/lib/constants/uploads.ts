/**
 * Upload rules. Files go straight from the browser to Cloudflare R2 (see steering 04).
 */

/** Maximum size of one uploaded file, in bytes. Change this one number to raise or lower it. */
export const UPLOAD_MAX_BYTES = 100 * 1024 * 1024

/** Presigned PUT URLs expire after this many seconds. */
export const PRESIGN_EXPIRES_SECONDS = 5 * 60

/** Images and videos accepted in the `media` collection. */
export const MEDIA_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
  'video/mp4',
  'video/quicktime',
  'video/webm',
] as const

/** Files accepted in the `documents` collection. */
export const DOCUMENT_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/csv',
  'text/plain',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const

/** R2 key prefixes (first path segment) per upload collection. */
export const UPLOAD_PREFIXES = {
  media: 'media',
  documents: 'documents',
} as const
export type UploadCollection = keyof typeof UPLOAD_PREFIXES

/**
 * Most files one pick (or drop) may add to the upload queue. Files upload one after another,
 * so this stays well under the presign rate limit (30 per minute per user).
 */
export const UPLOAD_MAX_FILES_PER_BATCH = 20

/** Human-readable size, e.g. `100 MB`. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value >= 10 || Number.isInteger(value) ? Math.round(value) : value.toFixed(1)} ${units[unit]}`
}
