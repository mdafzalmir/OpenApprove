import 'server-only'

import { getClientApprovals } from '@/server/controllers/approvals/approvals.queries'
import {
  getPortalCalendar,
  getPortalDocuments,
  getPortalHome,
  getPortalPerformance,
  getPortalRequests,
  getPortalTasks,
} from '@/server/controllers/portal/portal.queries'
import type { RawSearchParams } from '@/server/controllers/shared/staff'

import { ClientApprovals } from '../workspace/client-approvals'
import { PortalCalendar } from './portal-calendar'
import { PortalDocuments } from './portal-documents'
import { PortalOverview } from './portal-overview'
import { PortalPerformance } from './portal-performance'
import { PortalTasks } from './portal-tasks'
import { PortalUploads } from './portal-uploads'

/** Server loaders for the client side of each tab: fetch the DTO, hand it to the view. */

export async function PortalOverviewLoader() {
  return <PortalOverview data={await getPortalHome()} />
}

export async function PortalApprovalsLoader() {
  return <ClientApprovals items={await getClientApprovals()} />
}

export async function PortalCalendarLoader({ raw }: { raw: RawSearchParams }) {
  const data = await getPortalCalendar(raw)
  // Keyed by month so the open-item state resets when the month changes.
  return <PortalCalendar key={data.month} data={data} />
}

export async function PortalUploadsLoader({ raw }: { raw: RawSearchParams }) {
  return <PortalUploads data={await getPortalRequests(raw)} />
}

export async function PortalDocumentsLoader({ raw }: { raw: RawSearchParams }) {
  return <PortalDocuments data={await getPortalDocuments(raw)} />
}

export async function PortalPerformanceLoader() {
  return <PortalPerformance data={await getPortalPerformance()} />
}

export async function PortalTasksLoader({ raw }: { raw: RawSearchParams }) {
  return <PortalTasks data={await getPortalTasks(raw)} />
}
