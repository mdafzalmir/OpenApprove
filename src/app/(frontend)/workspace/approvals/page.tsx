import { BadgeCheck } from 'lucide-react'
import type { Metadata } from 'next'

import { ApprovalsLoader } from '@/components/manage/tabs/loaders'
import { ClientApprovalsLoader } from '@/components/workspace/client-approvals-loader'
import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Approvals' }

export default function ApprovalsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/approvals"
      searchParams={searchParams}
      needsClient
      title="Approvals"
      empty={{
        icon: BadgeCheck,
        title: 'Nothing waiting for approval',
        description: 'When new creatives are ready, they appear here with one-tap Approve.',
      }}
      // Client users: their creatives waiting for a decision.
      clientView={() => <ClientApprovalsLoader />}
      staff={{
        render: ({ clientId, raw }) => (clientId === null ? null : <ApprovalsLoader clientId={clientId} raw={raw} />),
      }}
    />
  )
}
