import 'server-only'

import { OverviewDashboard } from '@/components/insights/overview-dashboard'
import { getClientsTab } from '@/server/controllers/clients/clients.queries'
import { getFilesTab } from '@/server/controllers/files/files.queries'
import { getOverviewTab } from '@/server/controllers/insights/insights.queries'
import { getPerformanceTab } from '@/server/controllers/metrics/metrics.queries'
import { getApprovalsTab, getCalendarTab } from '@/server/controllers/posts/posts.queries'
import { getSettingsTab } from '@/server/controllers/settings/settings.queries'
import type { RawSearchParams } from '@/server/controllers/shared/staff'
import { getTasksTab } from '@/server/controllers/tasks/tasks.queries'

import { ApprovalsTab } from './approvals-tab'
import { CalendarTab } from './calendar-tab'
import { ClientsTab } from './clients-tab'
import { FilesTab } from './files-tab'
import { PerformanceTab } from './performance-tab'
import { SettingsTab } from './settings-tab'
import { TasksTab } from './tasks-tab'

/**
 * Server loaders for the staff side of each tab: fetch through the tab's query (Payload Local
 * API behind the repositories), then hand the DTO to the interactive client component.
 */

type ClientArgs = { clientId: number; raw: RawSearchParams }

export async function OverviewLoader({ clientId }: { clientId: number | null }) {
  return <OverviewDashboard data={await getOverviewTab(clientId)} />
}

export async function ClientsLoader({ raw }: { raw: RawSearchParams }) {
  return <ClientsTab data={await getClientsTab(raw)} />
}

export async function CalendarLoader({ clientId, raw }: ClientArgs) {
  const data = await getCalendarTab(clientId, raw)
  // Keyed by month so a new month starts with fresh view state.
  return <CalendarTab key={data.month} clientId={clientId} data={data} />
}

export async function ApprovalsLoader({ clientId, raw }: ClientArgs) {
  return <ApprovalsTab clientId={clientId} data={await getApprovalsTab(clientId, raw)} />
}

export async function FilesLoader({ clientId, raw }: ClientArgs) {
  return <FilesTab clientId={clientId} data={await getFilesTab(clientId, raw)} />
}

export async function TasksLoader({ clientId, raw }: ClientArgs) {
  return <TasksTab clientId={clientId} data={await getTasksTab(clientId, raw)} />
}

export async function PerformanceLoader({ clientId, raw }: ClientArgs) {
  return <PerformanceTab clientId={clientId} data={await getPerformanceTab(clientId, raw)} />
}

export async function SettingsLoader({ raw }: { raw: RawSearchParams }) {
  return <SettingsTab data={await getSettingsTab(raw)} />
}
