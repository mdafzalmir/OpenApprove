import type { LucideIcon } from 'lucide-react'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { EmptyState } from '@/components/common/empty-state'
import { PageHeader } from '@/components/common/page-header'
import { LANDING_PATH } from '@/server/controllers/auth/landing'
import { getWorkspaceView } from '@/server/controllers/workspace/workspace.queries'
import type { WorkspaceViewDTO } from '@/server/dto'

import { SelectClientPrompt } from './select-client-prompt'

export type SearchParams = Promise<Record<string, string | string[] | undefined>>

interface Props {
  path: string
  searchParams: SearchParams
  title: string
  /** Subtitle; receives the resolved view so it can name the client. */
  description: (view: WorkspaceViewDTO) => ReactNode
  /** Tabs other than Overview need one client selected (steering 01). */
  needsClient?: boolean
  /** Hidden from client users (redirects them to their landing tab). */
  staffOnly?: boolean
  empty: { icon: LucideIcon; title: string; description: string }
  children?: (view: WorkspaceViewDTO) => ReactNode
}

/**
 * Common frame for workspace tabs: resolves the session + selected client, enforces
 * staff-only tabs, asks staff to pick a client when needed, and renders the page header.
 */
export async function TabScaffold(props: Props) {
  const raw = (await props.searchParams).client
  const view = await getWorkspaceView(typeof raw === 'string' ? raw : undefined, props.path)

  if (props.staffOnly && view.session.role !== 'staff') redirect(LANDING_PATH[view.session.role])

  const needsPick = props.needsClient && view.session.role === 'staff' && !view.selectedClient
  const content = props.children?.(view)

  return (
    <div className="animate-page-in">
      <PageHeader title={props.title} description={props.description(view)} />
      {needsPick ? (
        <SelectClientPrompt tabLabel={props.title} />
      ) : (
        (content ?? <EmptyState icon={props.empty.icon} title={props.empty.title} description={props.empty.description} />)
      )}
    </div>
  )
}
