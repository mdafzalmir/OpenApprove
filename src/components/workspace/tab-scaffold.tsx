import type { LucideIcon } from 'lucide-react'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { EmptyState } from '@/components/common/empty-state'
import { LANDING_PATH } from '@/server/controllers/auth/landing'
import type { RawSearchParams } from '@/server/controllers/shared/staff'
import { getWorkspaceView } from '@/server/controllers/workspace/workspace.queries'
import type { WorkspaceViewDTO } from '@/server/dto'

import { SelectClientPrompt } from './select-client-prompt'

export type SearchParams = Promise<RawSearchParams>

interface Props {
  path: string
  searchParams: SearchParams
  /** Page name for screen readers and the empty state; not shown (the sidebar already says where you are). */
  title: string
  /** Tabs other than Overview, Clients and Settings need one client selected (steering 01). */
  needsClient?: boolean
  /** Hidden from client users (redirects them to their landing tab). */
  staffOnly?: boolean
  empty: { icon: LucideIcon; title: string; description: string }
  /** Client users' content. Falls back to the empty state. */
  clientView?: (args: { view: WorkspaceViewDTO; raw: RawSearchParams }) => ReactNode
  /**
   * Staff content: what staff manage on this tab (it carries its own main button).
   * `clientId` is the selected client (null only when the tab does not need one).
   */
  staff?: {
    render: (args: {
      view: WorkspaceViewDTO
      clientId: number | null
      raw: RawSearchParams
    }) => ReactNode
  }
}

/**
 * Common frame for workspace tabs: resolves the session + selected client, enforces
 * staff-only tabs, asks staff to pick a client when needed, and renders the tab.
 */
export async function TabScaffold(props: Props) {
  const raw = await props.searchParams
  const requested = raw.client
  const view = await getWorkspaceView(
    typeof requested === 'string' ? requested : undefined,
    props.path,
  )
  if (props.staffOnly && view.session.role !== 'staff') redirect(LANDING_PATH[view.session.role])

  const isStaff = view.session.role === 'staff'
  const needsPick = props.needsClient && isStaff && !view.selectedClient
  const staffContent =
    isStaff && !needsPick && props.staff
      ? props.staff.render({ view, clientId: view.selectedClient?.id ?? null, raw })
      : undefined
  const content = staffContent ?? (isStaff ? undefined : props.clientView?.({ view, raw }))

  return (
    <div className="animate-page-in">
      <h1 className="sr-only">{props.title}</h1>
      {needsPick ? (
        <SelectClientPrompt tabLabel={props.title} />
      ) : (
        (content ?? (
          <EmptyState
            icon={props.empty.icon}
            title={props.empty.title}
            description={props.empty.description}
          />
        ))
      )}
    </div>
  )
}
