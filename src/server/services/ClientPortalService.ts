import { monthBounds } from '@/lib/calendar/month-grid'
import {
  PORTAL_PREVIEW_ITEMS,
  PORTAL_RECENT_DOCUMENTS,
  PORTAL_TREND_MONTHS,
  PORTAL_UPCOMING_DAYS,
  PORTAL_UPCOMING_ITEMS,
} from '@/lib/constants/portal'
import { addDays, monthKey } from '@/lib/dates'
import { countStatuses } from '@/lib/insights/aggregate'
import type {
  AssetRequestDTO,
  DocumentDTO,
  PageDTO,
  PortalHomeDTO,
  PortalPostSummaryDTO,
  PostDTO,
  TaskDTO,
} from '@/server/dto'
import type { Actor } from '@/server/modules/context'
import type { AssetRequestRepository } from '@/server/repositories/AssetRequestRepository'
import type { DocumentRepository } from '@/server/repositories/DocumentRepository'
import type { PostRepository } from '@/server/repositories/PostRepository'
import type { TaskRepository } from '@/server/repositories/TaskRepository'

import { assertClient } from './guards'
import type { InsightsService } from './InsightsService'

export interface ClientPortalPorts {
  posts: Pick<PostRepository, 'list' | 'listInRange' | 'statsInRange'>
  assetRequests: Pick<AssetRequestRepository, 'list'>
  tasks: Pick<TaskRepository, 'list'>
  documents: Pick<DocumentRepository, 'list'>
  insights: Pick<InsightsService, 'cycle' | 'performance'>
}

const toSummary = (p: PostDTO): PortalPostSummaryDTO => ({
  id: p.id,
  title: p.title,
  date: p.date,
  type: p.type,
  status: p.status,
  thumbnailUrl: p.media.find((m) => m.mimeType?.startsWith('image/') && m.url)?.url ?? null,
})

const due = (r: { id: number; title: string; dueDate: string }) => ({
  id: r.id,
  title: r.title,
  dueDate: r.dueDate,
})

/**
 * Read side of the client portal. Every method is for client users only and always reads
 * their own client; repositories enforce the same scope again (steering 03, rule 5).
 */
export class ClientPortalService {
  constructor(
    private readonly ports: ClientPortalPorts,
    private readonly actor: Actor,
  ) {}

  /**
   * The client Overview in one round of parallel queries.
   * @param today `YYYY-MM-DD` in the app time zone
   * @throws ForbiddenError for staff
   */
  async home(today: string): Promise<PortalHomeDTO> {
    const clientId = assertClient(this.actor)
    const month = monthKey(today)
    const { from, to } = monthBounds(month)
    const [approvals, requests, tasks, upcoming, monthPosts, documents, cycle, performance] =
      await Promise.all([
        this.ports.posts.list({ clientId, statuses: ['In review'] }),
        this.ports.assetRequests.list({ clientId, status: 'Open' }),
        this.ports.tasks.list({ clientId, owner: 'client', status: 'To do' }),
        this.ports.posts.statsInRange(clientId, today, addDays(today, PORTAL_UPCOMING_DAYS - 1)),
        this.ports.posts.statsInRange(clientId, from, to),
        this.ports.documents.list({ clientId }),
        this.ports.insights.cycle(clientId, today),
        this.ports.insights.performance(clientId, today),
      ])

    return {
      today,
      month,
      statusThisMonth: countStatuses(monthPosts),
      trend: performance.trend.slice(-PORTAL_TREND_MONTHS),
      approvals: {
        total: approvals.total,
        items: approvals.items.slice(0, PORTAL_PREVIEW_ITEMS).map(toSummary),
      },
      requests: {
        total: requests.total,
        items: requests.items.slice(0, PORTAL_PREVIEW_ITEMS).map(due),
      },
      tasks: { total: tasks.total, items: tasks.items.slice(0, PORTAL_PREVIEW_ITEMS).map(due) },
      upcoming: upcoming
        .slice(0, PORTAL_UPCOMING_ITEMS)
        .map((p) => ({
          id: p.id,
          clientId: p.clientId,
          title: p.title,
          date: p.date,
          type: p.type,
          status: p.status,
        })),
      cycle,
      results: performance.latest,
      documents: documents.items.slice(0, PORTAL_RECENT_DOCUMENTS),
    }
  }

  /** The client's posts dated in `[from, to]`, by date, with creatives. */
  calendar(from: string, to: string): Promise<PostDTO[]> {
    return this.ports.posts.listInRange(assertClient(this.actor), from, to)
  }

  /** File requests, open first, with what the client already sent. */
  requests(page: number): Promise<PageDTO<AssetRequestDTO>> {
    return this.ports.assetRequests.list({ clientId: assertClient(this.actor), page })
  }

  /** Documents shared with the client, newest first. */
  documents(query: { search?: string; page: number }): Promise<PageDTO<DocumentDTO>> {
    return this.ports.documents.list({ clientId: assertClient(this.actor), ...query })
  }

  /** Shared to-dos, open first. */
  tasks(page: number): Promise<PageDTO<TaskDTO>> {
    return this.ports.tasks.list({ clientId: assertClient(this.actor), page })
  }
}
