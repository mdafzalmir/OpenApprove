import { BadgeCheck } from 'lucide-react'
import type { Metadata } from 'next'

import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Approvals' }

export default function ApprovalsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/approvals"
      searchParams={searchParams}
      needsClient
      title="Approvals"
      description={(v) =>
        v.session.role === 'client'
          ? 'Check each creative, then approve it or ask for changes.'
          : `Creatives sent to ${v.selectedClient?.name} for approval.`
      }
      empty={{
        icon: BadgeCheck,
        title: 'Nothing waiting for approval',
        description: 'When new creatives are ready, they appear here with one-tap Approve.',
      }}
    />
  )
}
