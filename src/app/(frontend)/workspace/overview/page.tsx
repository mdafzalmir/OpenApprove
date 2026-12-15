import { LayoutDashboard } from 'lucide-react'
import type { Metadata } from 'next'

import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Overview' }

export default function OverviewPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/overview"
      searchParams={searchParams}
      staffOnly
      title="Overview"
      description={(v) => (v.selectedClient ? `How ${v.selectedClient.name} is doing this cycle.` : 'Everything across your clients.')}
      empty={{
        icon: LayoutDashboard,
        title: 'Your agency at a glance',
        description: 'Client progress, items waiting on you and recent activity will appear here.',
      }}
    />
  )
}
