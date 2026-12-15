import { CalendarDays } from 'lucide-react'
import type { Metadata } from 'next'

import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Calendar' }

export default function CalendarPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/calendar"
      searchParams={searchParams}
      needsClient
      title="Calendar"
      description={(v) =>
        v.session.role === 'client' ? 'What is planned for your pages.' : `Content plan for ${v.selectedClient?.name}.`
      }
      empty={{
        icon: CalendarDays,
        title: 'No content planned yet',
        description: 'Planned posts, reels, carousels and stories show up here by date.',
      }}
    />
  )
}
