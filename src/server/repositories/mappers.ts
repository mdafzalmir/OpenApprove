import 'server-only'

import type { PaginatedDocs, Where } from 'payload'

import { isoToYmd } from '@/lib/dates'
import type { FileSummaryDTO, PageDTO } from '@/server/dto'

/** Stored day instant → `YYYY-MM-DD` in the app zone; tolerant of bad data. */
export function toYmd(value: string | null | undefined): string {
  if (!value) return ''
  try {
    return isoToYmd(value)
  } catch {
    return ''
  }
}

/** Payload paginated result → serializable page DTO. */
export function toPage<D, T>(result: PaginatedDocs<D>, map: (doc: D) => T): PageDTO<T> {
  return {
    items: result.docs.map(map),
    total: result.totalDocs,
    page: result.page ?? 1,
    pageCount: Math.max(1, result.totalPages),
  }
}

/** Case-insensitive "any of these fields contains every word" filter. Empty text adds nothing. */
export function searchWhere(fields: string[], text: string | undefined): Where | null {
  const q = text?.trim()
  if (!q) return null
  return { or: fields.map((field) => ({ [field]: { like: q } })) }
}

/** ANDs the non-empty constraints together. */
export function allOf(...parts: Array<Where | null | undefined>): Where {
  const list = parts.filter((p): p is Where => Boolean(p) && Object.keys(p as Where).length > 0)
  if (list.length === 0) return {}
  if (list.length === 1) return list[0] as Where
  return { and: list }
}

interface FileLike {
  id: number
  filename?: string | null
  url?: string | null
  mimeType?: string | null
  filesize?: number | null
}

/** Minimal file info for lists and previews. */
export function toFileSummary(doc: FileLike): FileSummaryDTO {
  return {
    id: doc.id,
    filename: doc.filename ?? null,
    url: doc.url ?? null,
    mimeType: doc.mimeType ?? null,
    filesize: doc.filesize ?? null,
  }
}

/** Populated relationship values only (ids are skipped). */
export function populated<T extends { id: number }>(
  values: ReadonlyArray<number | T> | null | undefined,
): T[] {
  return (values ?? []).filter((v): v is T => typeof v === 'object' && v !== null)
}
