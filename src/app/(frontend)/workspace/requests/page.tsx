import { Inbox } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { PortalUploadsLoader } from '@/components/portal/loaders'
import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'
import { filesHref } from '@/lib/workspace/files-href'

export const metadata: Metadata = { title: 'Uploads' }

/** Client "Uploads" tab. Staff manage requests in Files, so they are sent there. */
export default function RequestsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/requests"
      searchParams={searchParams}
      title="Uploads"
      empty={{
        icon: Inbox,
        title: 'No open requests',
        description: 'Requests for photos, videos or logos appear here with a due date.',
      }}
      clientView={({ raw }) => <PortalUploadsLoader raw={raw} />}
      staff={{ render: ({ raw }) => redirect(filesHref('requests', raw)) }}
    />
  )
}
