import { ChartColumn } from 'lucide-react'
import type { Metadata } from 'next'

import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Performance' }

export default function PerformancePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/performance"
      searchParams={searchParams}
      needsClient
      title="Performance"
      description={(v) =>
        v.session.role === 'client' ? 'How your pages did each month.' : `Monthly results for ${v.selectedClient?.name}.`
      }
      empty={{
        icon: ChartColumn,
        title: 'No numbers yet',
        description: 'Reach, views, engagement and profile visits appear here once a month is recorded.',
      }}
    />
  )
}
