import 'server-only'

import { notFound } from 'next/navigation'

import { monthGrid } from '@/lib/calendar/month-grid'
import type { PostStatus } from '@/lib/constants/content'
import { monthKey, todayYmd } from '@/lib/dates'
import type { CommentDTO, PageDTO, PostDTO, PostDefaultsDTO } from '@/server/dto'
import { NotFoundError } from '@/server/errors'

import { zId, zMonth, zOptionalEnum, zYmd } from '../shared/fields'
import { listParams, param, staffContainer, type RawSearchParams } from '../shared/staff'

/** Statuses that mean "waiting on someone" in the staff Approvals tab. */
export const APPROVAL_STATUSES = [
  'In review',
  'Revision requested',
] as const satisfies readonly PostStatus[]

export const CALENDAR_VIEWS = ['month', 'day'] as const
export type CalendarView = (typeof CALENDAR_VIEWS)[number]

export interface CalendarTabDTO {
  /** `YYYY-MM` shown. */
  month: string
  /** Rows of 7 days, Monday first, covering the month. */
  weeks: string[][]
  /** Every post dated inside the grid. */
  posts: PostDTO[]
  today: string
  view: CalendarView
  /** Selected day for the day view (inside the grid). */
  day: string
  defaults: PostDefaultsDTO
}

export interface ApprovalsTabDTO {
  list: PageDTO<PostDTO>
  status: PostStatus | null
  defaults: PostDefaultsDTO
}

const optionalDay = zYmd.optional().catch(undefined)
const optionalMonth = zMonth.optional().catch(undefined)

/**
 * Staff Calendar tab: one month grid of the selected client's posts (`?month=YYYY-MM`),
 * or one day of it (`?view=day&day=YYYY-MM-DD`). The whole month is loaded at once,
 * so moving between days of the month needs no server call.
 */
export async function getCalendarTab(
  clientId: number,
  raw: RawSearchParams,
): Promise<CalendarTabDTO> {
  const container = await staffContainer('/workspace/calendar')
  const today = todayYmd()
  const dayParam = optionalDay.parse(param(raw, 'day'))
  const month =
    optionalMonth.parse(param(raw, 'month')) ?? (dayParam ? monthKey(dayParam) : monthKey(today))
  const grid = monthGrid(month)
  const inGrid = (d: string | undefined) => d !== undefined && d >= grid.from && d <= grid.to
  const day = inGrid(dayParam)
    ? (dayParam as string)
    : monthKey(today) === month
      ? today
      : `${month}-01`
  const view = zOptionalEnum(CALENDAR_VIEWS).parse(param(raw, 'view')) ?? 'month'

  const [posts, defaults] = await Promise.all([
    container.posts.listRange(clientId, grid.from, grid.to),
    container.posts.defaults(clientId),
  ])
  return { month, weeks: grid.weeks, posts, today, view, day, defaults }
}

/** Staff Approvals tab: the selected client's posts in review or with changes requested. */
export async function getApprovalsTab(
  clientId: number,
  raw: RawSearchParams,
): Promise<ApprovalsTabDTO> {
  const container = await staffContainer('/workspace/approvals')
  const { search, page } = listParams(raw)
  const status = zOptionalEnum(APPROVAL_STATUSES).parse(param(raw, 'status')) ?? null
  const [list, defaults] = await Promise.all([
    container.posts.list({
      clientId,
      search,
      page,
      statuses: status ? [status] : APPROVAL_STATUSES,
    }),
    container.posts.defaults(clientId),
  ])
  return { list, status, defaults }
}

export interface PostPageDTO {
  post: PostDTO
  /** Oldest first. */
  comments: CommentDTO[]
  /** False when R2 is not configured: files cannot be uploaded (links still work). */
  storageReady: boolean
}

/**
 * Staff post page (`/workspace/calendar/<id>` or `/workspace/approvals/<id>`).
 * Missing or invalid ids show the not-found page.
 */
export async function getPostPage(rawId: string, path: string): Promise<PostPageDTO> {
  const container = await staffContainer(path)
  const parsed = zId.safeParse(rawId)
  if (!parsed.success) notFound()
  try {
    const [post, comments] = await Promise.all([
      container.posts.get(parsed.data),
      container.posts.thread(parsed.data),
    ])
    return { post, comments, storageReady: container.assets.storageReady }
  } catch (error) {
    if (error instanceof NotFoundError) notFound()
    throw error
  }
}
