import type { ContentType, PostStatus } from '@/lib/constants/content'
import type { MonthPoint } from '@/lib/insights/aggregate'

import type { OverviewDTO, PerformanceInsightsDTO, UpcomingPostDTO } from './insights'
import type { DocumentDTO } from './manage'

/** View models for the client portal (what client users see). Dates are `YYYY-MM-DD`. */

export interface PortalPostSummaryDTO {
  id: number
  title: string
  date: string
  type: ContentType
  status: PostStatus
  /** First image creative, for a small preview. */
  thumbnailUrl: string | null
}

/** Something with a due date: a file request or a task. */
export interface PortalDueItemDTO {
  id: number
  title: string
  dueDate: string
}

/** A short list plus the full count behind it. */
export interface PortalPreview<T> {
  total: number
  items: T[]
}

/** Client Overview: what needs them, what is coming, how the account is doing. */
export interface PortalHomeDTO {
  today: string
  /** `YYYY-MM` of the "this month" numbers. */
  month: string
  /** Content dated this month, per status (every status present). */
  statusThisMonth: Record<PostStatus, number>
  /** Recent months of results, oldest first (zeros where nothing was recorded). */
  trend: MonthPoint[]
  /** Creatives waiting for their decision, soonest first. */
  approvals: PortalPreview<PortalPostSummaryDTO>
  /** Open file requests, soonest due first. */
  requests: PortalPreview<PortalDueItemDTO>
  /** Open tasks assigned to the client, soonest due first. */
  tasks: PortalPreview<PortalDueItemDTO>
  /** Content dated in the next few days, soonest first. */
  upcoming: UpcomingPostDTO[]
  /** Package progress this cycle; null without a package. */
  cycle: OverviewDTO['cycle']
  /** Latest month with numbers; null before the first month is recorded. */
  results: PerformanceInsightsDTO['latest']
  /** Most recently shared documents. */
  documents: DocumentDTO[]
}
