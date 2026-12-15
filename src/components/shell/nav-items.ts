import {
  BadgeCheck,
  CalendarDays,
  ChartColumn,
  FileText,
  Inbox,
  LayoutDashboard,
  ListChecks,
  Upload,
  type LucideIcon,
} from 'lucide-react'

import type { Role } from '@/lib/constants/content'
import type { BadgeCountsDTO } from '@/server/dto'

export type TabKey = 'overview' | 'calendar' | 'approvals' | 'requests' | 'documents' | 'tasks' | 'performance'

export interface NavItem {
  key: TabKey
  label: string
  icon: LucideIcon
  /** Which badge count to show, if any. */
  badge?: keyof BadgeCountsDTO
  /** Shown in the mobile bottom bar (max 4, plus "More"). */
  primary: boolean
}

/** Navigation per role (steering 01 + decisions 48/49). Order = sidebar order. */
export const NAV_ITEMS: Record<Role, NavItem[]> = {
  staff: [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard, primary: true },
    { key: 'calendar', label: 'Calendar', icon: CalendarDays, primary: true },
    { key: 'approvals', label: 'Approvals', icon: BadgeCheck, badge: 'approvals', primary: true },
    { key: 'requests', label: 'Requests', icon: Inbox, badge: 'requests', primary: true },
    { key: 'documents', label: 'Documents', icon: FileText, primary: false },
    { key: 'tasks', label: 'Tasks', icon: ListChecks, primary: false },
    { key: 'performance', label: 'Performance', icon: ChartColumn, primary: false },
  ],
  client: [
    { key: 'approvals', label: 'Approvals', icon: BadgeCheck, badge: 'approvals', primary: true },
    { key: 'calendar', label: 'Calendar', icon: CalendarDays, primary: true },
    { key: 'requests', label: 'Uploads', icon: Upload, badge: 'requests', primary: true },
    { key: 'documents', label: 'Documents', icon: FileText, primary: true },
    { key: 'performance', label: 'Performance', icon: ChartColumn, primary: false },
    { key: 'tasks', label: 'Tasks', icon: ListChecks, primary: false },
  ],
}

/** The tab key of a workspace pathname, e.g. `/workspace/calendar` → `calendar`. */
export function tabFromPath(pathname: string): TabKey | null {
  const segment = pathname.split('/')[2]
  const all = NAV_ITEMS.staff.map((i) => i.key)
  return all.includes(segment as TabKey) ? (segment as TabKey) : null
}
