import { CalendarDays } from 'lucide-react'
import type { Metadata } from 'next'

import { CalendarLoader } from '@/components/manage/tabs/loaders'
import { PortalCalendarLoader } from '@/components/portal/loaders'
import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Calendar' }

export default function CalendarPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/calendar"
      searchParams={searchParams}
      needsClient
      title="Calendar"
      empty={{
        icon: CalendarDays,
        title: 'No content planned yet',
        description: 'Planned posts, reels, carousels and stories show up here by date.',
      }}
      clientView={({ raw }) => <PortalCalendarLoader raw={raw} />}
      staff={{
        render: ({ clientId, raw }) =>
          clientId === null ? null : <CalendarLoader clientId={clientId} raw={raw} />,
      }}
    />
  )
}
