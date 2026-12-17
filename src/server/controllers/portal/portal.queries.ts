import 'server-only'

import { redirect } from 'next/navigation'

import { monthGrid } from '@/lib/calendar/month-grid'
import { monthKey, todayYmd } from '@/lib/dates'
import type {
  AssetRequestDTO,
  DocumentDTO,
  PageDTO,
  PerformanceInsightsDTO,
  PortalHomeDTO,
  PostDTO,
  TaskDTO,
} from '@/server/dto'
import { createContainer, type Container } from '@/server/modules/container'
import { requireSessionOrRedirect } from '@/server/modules/context'
import { LANDING_PATH } from '@/server/services/AuthService'

import { zMonth } from '../shared/fields'
import { listParams, param, type RawSearchParams } from '../shared/staff'

/**
 * Client portal tab queries. Each one is for client users only: staff are sent to their own
 * landing page, logged-out visitors to /login.
 */
async function portal(path: string): Promise<{ container: Container; clientId: number }> {
  const ctx = await requireSessionOrRedirect(path)
  if (ctx.role !== 'client' || ctx.clientId === null) redirect(LANDING_PATH[ctx.role])
  return { container: createContainer(ctx), clientId: ctx.clientId }
}

/** Client Overview: what needs them, what is coming, how the account is doing. */
export async function getPortalHome(): Promise<PortalHomeDTO> {
  const { container } = await portal('/workspace/overview')
  return container.portal.home(todayYmd())
}

export interface PortalCalendarDTO {
  /** `YYYY-MM` shown. */
  month: string
  /** Rows of 7 days, Monday first. */
  weeks: string[][]
  posts: PostDTO[]
  today: string
}

const optionalMonth = zMonth.optional().catch(undefined)

/** Client Calendar: one month (`?month=YYYY-MM`) of their content. */
export async function getPortalCalendar(raw: RawSearchParams): Promise<PortalCalendarDTO> {
  const { container } = await portal('/workspace/calendar')
  const today = todayYmd()
  const month = optionalMonth.parse(param(raw, 'month')) ?? monthKey(today)
  const grid = monthGrid(month)
  const posts = await container.portal.calendar(grid.from, grid.to)
  return { month, weeks: grid.weeks, posts, today }
}

export interface PortalRequestsDTO {
  list: PageDTO<AssetRequestDTO>
  clientId: number
  today: string
  /** False when file storage is not configured: uploads are off. */
  storageReady: boolean
}

/** Client Uploads: what the team asked for, open first. */
export async function getPortalRequests(raw: RawSearchParams): Promise<PortalRequestsDTO> {
  const { container, clientId } = await portal('/workspace/requests')
  const { page } = listParams(raw)
  const list = await container.portal.requests(page)
  return { list, clientId, today: todayYmd(), storageReady: container.assets.storageReady }
}

export interface PortalDocumentsDTO {
  list: PageDTO<DocumentDTO>
  /** True when the list is filtered by `?q=` (so an empty list means "no match", not "nothing shared"). */
  searching: boolean
}

/** Client Documents: files shared with them, newest first (`?q=` searches). */
export async function getPortalDocuments(raw: RawSearchParams): Promise<PortalDocumentsDTO> {
  const { container } = await portal('/workspace/documents')
  const { search, page } = listParams(raw)
  const list = await container.portal.documents({ search, page })
  return { list, searching: Boolean(search) }
}

export interface PortalTasksDTO {
  list: PageDTO<TaskDTO>
  today: string
}

/** Client Tasks: shared to-dos, open first. */
export async function getPortalTasks(raw: RawSearchParams): Promise<PortalTasksDTO> {
  const { container } = await portal('/workspace/tasks')
  const { page } = listParams(raw)
  return { list: await container.portal.tasks(page), today: todayYmd() }
}

/** Client Performance: their last 12 months, read-only. */
export async function getPortalPerformance(): Promise<PerformanceInsightsDTO> {
  const { container, clientId } = await portal('/workspace/performance')
  return container.insights.performance(clientId, todayYmd())
}
