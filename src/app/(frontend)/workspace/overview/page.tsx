import { LayoutDashboard } from 'lucide-react'
import type { Metadata } from 'next'

import { OverviewLoader } from '@/components/manage/tabs/loaders'
import { PortalOverviewLoader } from '@/components/portal/loaders'
import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Overview' }

export default function OverviewPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/overview"
      searchParams={searchParams}
      title="Overview"
      empty={{
        icon: LayoutDashboard,
        title: 'Your agency at a glance',
        description: 'Client progress, items waiting on you and recent results appear here.',
      }}
      clientView={() => <PortalOverviewLoader />}
      staff={{ render: ({ clientId }) => <OverviewLoader clientId={clientId} /> }}
    />
  )
}
