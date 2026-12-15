import { Inbox } from 'lucide-react'
import type { Metadata } from 'next'

import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Requests' }

export default function RequestsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/requests"
      searchParams={searchParams}
      needsClient
      title="Uploads & requests"
      description={(v) =>
        v.session.role === 'client'
          ? 'Files we need from you. Upload straight from your phone.'
          : `Files requested from ${v.selectedClient?.name}.`
      }
      empty={{
        icon: Inbox,
        title: 'No open requests',
        description: 'Requests for photos, videos or logos appear here with a due date.',
      }}
    />
  )
}
