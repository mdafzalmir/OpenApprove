import {
  BadgeCheck,
  Building2,
  CalendarDays,
  ChartColumn,
  FileText,
  FolderOpen,
  LayoutDashboard,
  ListChecks,
  Settings,
  Upload,
  type LucideIcon,
} from 'lucide-react'

import type { Role } from '@/lib/constants/content'
import type { BadgeCountsDTO } from '@/server/dto'

export type TabKey =
  | 'overview'
  | 'clients'
  | 'calendar'
  | 'approvals'
  | 'files'
  | 'requests'
  | 'documents'
  | 'tasks'
  | 'performance'
  | 'settings'

export interface NavItem {
  key: TabKey
  label: string
  icon: LucideIcon
  /** Which badge count to show, if any. */
  badge?: keyof BadgeCountsDTO
  /** Shown in the mobile bottom bar (max 4, plus "More"). */
  primary: boolean
  /** Staff: the "+" next to the item opens this create dialog (`?new=<param>`). */
  create?: { param: string; label: string }
}

/**
 * Navigation per role (steering 01 + decisions 48/49). Order = sidebar order.
 * Everything staff manage lives in these tabs; there is no separate admin area.
 */
export const NAV_ITEMS: Record<Role, NavItem[]> = {
  staff: [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard, primary: true },
    {
      key: 'clients',
      label: 'Clients',
      icon: Building2,
      primary: true,
      create: { param: 'client', label: 'Add client' },
    },
    {
      key: 'calendar',
      label: 'Calendar',
      icon: CalendarDays,
      primary: true,
      create: { param: 'post', label: 'Add content' },
    },
    {
      key: 'approvals',
      label: 'Approvals',
      icon: BadgeCheck,
      badge: 'approvals',
      primary: true,
      create: { param: 'approval', label: 'Upload for approval' },
    },
    {
      key: 'files',
      label: 'Files',
      icon: FolderOpen,
      badge: 'requests',
      primary: false,
      create: { param: 'request', label: 'Create asset request' },
    },
    {
      key: 'tasks',
      label: 'Tasks',
      icon: ListChecks,
      primary: false,
      create: { param: 'task', label: 'Add task' },
    },
    {
      key: 'performance',
      label: 'Performance',
      icon: ChartColumn,
      primary: false,
      create: { param: 'metrics', label: 'Add month' },
    },
    { key: 'settings', label: 'Settings', icon: Settings, primary: false },
  ],
  // Client landing is Overview: one calm page that says what needs them, then links to each tab.
  client: [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard, primary: true },
    { key: 'approvals', label: 'Approvals', icon: BadgeCheck, badge: 'approvals', primary: true },
    { key: 'calendar', label: 'Calendar', icon: CalendarDays, primary: true },
    { key: 'requests', label: 'Uploads', icon: Upload, badge: 'requests', primary: true },
    { key: 'documents', label: 'Documents', icon: FileText, primary: false },
    { key: 'performance', label: 'Performance', icon: ChartColumn, primary: false },
    { key: 'tasks', label: 'Tasks', icon: ListChecks, primary: false },
  ],
}

/** The tab key of a workspace pathname, e.g. `/workspace/calendar` → `calendar`. */
export function tabFromPath(pathname: string): TabKey | null {
  const segment = pathname.split('/')[2]
  const all = [...NAV_ITEMS.staff, ...NAV_ITEMS.client].map((i) => i.key)
  return all.includes(segment as TabKey) ? (segment as TabKey) : null
}
