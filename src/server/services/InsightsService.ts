import { currentCycle } from '@/lib/calendar/cycle'
import { monthBounds } from '@/lib/calendar/month-grid'
import { CONTENT_TYPES, DELIVERABLE_KEYS } from '@/lib/constants/content'
import { addDays, monthKey } from '@/lib/dates'
import {
  METRIC_KEYS,
  countStatuses,
  lastMonths,
  latestWithData,
  percentChange,
  sumByMonth,
  type MonthPoint,
} from '@/lib/insights/aggregate'
import type { ClientOptionDTO, OverviewDTO, PerformanceInsightsDTO } from '@/server/dto'
import { NotFoundError } from '@/server/errors'
import type { Actor } from '@/server/modules/context'
import type { AssetRequestRepository } from '@/server/repositories/AssetRequestRepository'
import type { ClientRepository } from '@/server/repositories/ClientRepository'
import type { MonthlyMetricsRepository } from '@/server/repositories/MonthlyMetricsRepository'
import type { PackageRepository } from '@/server/repositories/PackageRepository'
import type { PostRepository } from '@/server/repositories/PostRepository'
import type { TaskRepository } from '@/server/repositories/TaskRepository'

import { assertStaff, scopedClientId } from './guards'

export interface InsightsPorts {
  posts: Pick<PostRepository, 'statsInRange' | 'countByStatusPerClient'>
  metrics: Pick<MonthlyMetricsRepository, 'inMonths'>
  clients: { listOptions(): Promise<ClientOptionDTO[]>; get: ClientRepository['get'] }
  packages: Pick<PackageRepository, 'get'>
  assetRequests: Pick<AssetRequestRepository, 'countOpenPerClient'>
  tasks: Pick<TaskRepository, 'countOpen'>
}

const TREND_MONTHS = 6
const PERFORMANCE_MONTHS = 12
const UPCOMING_DAYS = 7
const TOP_CLIENTS = 8

const sumFor = (map: Map<number, number>, clientId: number | null) =>
  clientId === null ? [...map.values()].reduce((a, b) => a + b, 0) : (map.get(clientId) ?? 0)

function latestBlock(series: MonthPoint[]): OverviewDTO['latest'] {
  const { latest, previous } = latestWithData(series)
  if (!latest) return null
  const { month, ...values } = latest
  const change = Object.fromEntries(
    METRIC_KEYS.map((k) => [k, previous ? percentChange(latest[k], previous[k]) : null]),
  )
  return { month, values, change }
}

/**
 * Read-only numbers for charts. Every query reads only the columns it needs (Payload `select`
 * or COUNT), and aggregation happens here in memory, so a page needs a handful of small queries.
 */
export class InsightsService {
  constructor(
    private readonly ports: InsightsPorts,
    private readonly actor: Actor,
  ) {}

  /**
   * Overview for all clients (`clientId` null) or one client.
   * @param today `YYYY-MM-DD` in the app time zone
   */
  async overview(clientId: number | null, today: string): Promise<OverviewDTO> {
    assertStaff(this.actor)
    const month = monthKey(today)
    const { from, to } = monthBounds(month)
    const months = lastMonths(month, TREND_MONTHS)

    const [clients, monthPosts, upcomingPosts, metricRows, inReview, changes, openReq, tasks] =
      await Promise.all([
        this.ports.clients.listOptions(),
        this.ports.posts.statsInRange(clientId, from, to),
        this.ports.posts.statsInRange(clientId, today, addDays(today, UPCOMING_DAYS - 1)),
        this.ports.metrics.inMonths(clientId, months[0] ?? month, month),
        this.ports.posts.countByStatusPerClient('In review'),
        this.ports.posts.countByStatusPerClient('Revision requested'),
        this.ports.assetRequests.countOpenPerClient(),
        this.ports.tasks.countOpen(clientId, today),
      ])

    const trend = sumByMonth(metricRows, months)
    const latest = latestBlock(trend)
    const statusThisMonth = countStatuses(monthPosts)

    return {
      month,
      kpis: {
        activeClients: clients.filter((c) => c.status === 'Active').length,
        totalClients: clients.length,
        contentThisMonth: monthPosts.length,
        publishedThisMonth: statusThisMonth.Published,
        waitingOnClient: sumFor(inReview, clientId),
        changesRequested: sumFor(changes, clientId),
        openRequests: sumFor(openReq, clientId),
        openTasks: tasks.open,
        overdueTasks: tasks.overdue,
      },
      statusThisMonth,
      trend,
      latest,
      clients:
        clientId === null
          ? this.clientRows(clients, monthPosts, metricRows, inReview, latest?.month ?? null)
          : [],
      cycle: clientId === null ? null : await this.cycle(clientId, today),
      upcoming: upcomingPosts.map((p) => ({
        id: p.id,
        clientId: p.clientId,
        title: p.title,
        date: p.date,
        type: p.type,
        status: p.status,
      })),
    }
  }

  /**
   * Monthly numbers of one client for the Performance charts. Client users may read their own
   * (R12.6): their id always wins over `clientId`.
   */
  async performance(clientId: number, today: string): Promise<PerformanceInsightsDTO> {
    const id = scopedClientId(this.actor, clientId)
    const months = lastMonths(monthKey(today), PERFORMANCE_MONTHS)
    const rows = await this.ports.metrics.inMonths(
      id,
      months[0] ?? monthKey(today),
      monthKey(today),
    )
    const trend = sumByMonth(rows, months)
    return { trend, latest: latestBlock(trend) }
  }

  private clientRows(
    clients: ClientOptionDTO[],
    posts: Awaited<ReturnType<InsightsPorts['posts']['statsInRange']>>,
    metrics: Awaited<ReturnType<InsightsPorts['metrics']['inMonths']>>,
    inReview: Map<number, number>,
    latestMonth: string | null,
  ) {
    return clients
      .map((c) => {
        const own = posts.filter((p) => p.clientId === c.id)
        return {
          clientId: c.id,
          name: c.name,
          planned: own.length,
          published: own.filter((p) => p.status === 'Published').length,
          waiting: inReview.get(c.id) ?? 0,
          views: metrics.find((m) => m.clientId === c.id && m.month === latestMonth)?.views ?? 0,
        }
      })
      .sort((a, b) => b.views - a.views || b.planned - a.planned)
      .slice(0, TOP_CLIENTS)
  }

  /**
   * Package progress in the client's current 30-day cycle; null without a package.
   * Client users always get their own client.
   */
  async cycle(clientId: number, today: string): Promise<OverviewDTO['cycle']> {
    const id = scopedClientId(this.actor, clientId)
    try {
      const client = await this.ports.clients.get(id)
      if (client.packageId === null || !client.startDate) return null
      const pkg = await this.ports.packages.get(client.packageId)
      const range = currentCycle(client.startDate, today)
      const posts = await this.ports.posts.statsInRange(id, range.from, range.to)
      return {
        ...range,
        packageName: pkg.name,
        types: CONTENT_TYPES.map((type) => {
          const own = posts.filter((p) => p.type === type)
          return {
            type,
            target: pkg.deliverables[DELIVERABLE_KEYS[type]],
            planned: own.length,
            published: own.filter((p) => p.status === 'Published').length,
          }
        }).filter((t) => t.target > 0 || t.planned > 0),
      }
    } catch (error) {
      if (error instanceof NotFoundError) return null
      throw error
    }
  }
}
