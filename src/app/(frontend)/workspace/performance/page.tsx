import { ChartColumn } from 'lucide-react'
import type { Metadata } from 'next'

import { PerformanceLoader } from '@/components/manage/tabs/loaders'
import { PortalPerformanceLoader } from '@/components/portal/loaders'
import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Performance' }

export default function PerformancePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/performance"
      searchParams={searchParams}
      needsClient
      title="Performance"
      empty={{
        icon: ChartColumn,
        title: 'No numbers yet',
        description:
          'Reach, views, engagement and profile visits appear here once a month is recorded.',
      }}
      clientView={() => <PortalPerformanceLoader />}
      staff={{
        render: ({ clientId, raw }) =>
          clientId === null ? null : <PerformanceLoader clientId={clientId} raw={raw} />,
      }}
    />
  )
}
