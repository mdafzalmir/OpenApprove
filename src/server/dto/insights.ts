import type { ContentType, PostStatus } from '@/lib/constants/content'
import type { MetricValues, MonthPoint } from '@/lib/insights/aggregate'

/** Chart-ready numbers for the staff Overview and Performance tabs. */

export interface UpcomingPostDTO {
  id: number
  clientId: number | null
  title: string
  date: string
  type: ContentType
  status: PostStatus
}

export interface ClientRowDTO {
  clientId: number
  name: string
  /** Content dated this month. */
  planned: number
  published: number
  waiting: number
  /** Views in the latest month that has numbers. */
  views: number
}

export interface CycleTypeDTO {
  type: ContentType
  target: number
  planned: number
  published: number
}

export interface OverviewDTO {
  /** `YYYY-MM` of the "this month" numbers. */
  month: string
  kpis: {
    activeClients: number
    totalClients: number
    contentThisMonth: number
    publishedThisMonth: number
    /** Posts in review, any date. */
    waitingOnClient: number
    changesRequested: number
    openRequests: number
    openTasks: number
    overdueTasks: number
  }
  statusThisMonth: Record<PostStatus, number>
  /** Last 6 months, summed across the clients in view. */
  trend: MonthPoint[]
  latest: {
    month: string
    values: MetricValues
    change: Partial<Record<keyof MetricValues, number | null>>
  } | null
  /** All clients only, sorted by views. */
  clients: ClientRowDTO[]
  /** One client only: package progress this 30-day cycle. */
  cycle: { from: string; to: string; packageName: string; types: CycleTypeDTO[] } | null
  /** Next 7 days, soonest first. */
  upcoming: UpcomingPostDTO[]
}

export interface PerformanceInsightsDTO {
  /** Last 12 months, oldest first. */
  trend: MonthPoint[]
  latest: {
    month: string
    values: MetricValues
    change: Partial<Record<keyof MetricValues, number | null>>
  } | null
}
