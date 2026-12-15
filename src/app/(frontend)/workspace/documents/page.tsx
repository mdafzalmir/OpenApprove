import { FileText } from 'lucide-react'
import type { Metadata } from 'next'

import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Documents' }

export default function DocumentsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/documents"
      searchParams={searchParams}
      needsClient
      title="Documents"
      description={(v) =>
        v.session.role === 'client' ? 'Contracts, reports and plans shared with you.' : `Files shared with ${v.selectedClient?.name}.`
      }
      empty={{
        icon: FileText,
        title: 'No documents yet',
        description: 'Contracts, monthly reports and strategy files appear here, ready to download.',
      }}
    />
  )
}
