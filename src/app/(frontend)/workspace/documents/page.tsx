import { FileText } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { PortalDocumentsLoader } from '@/components/portal/loaders'
import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'
import { filesHref } from '@/lib/workspace/files-href'

export const metadata: Metadata = { title: 'Documents' }

/** Client "Documents" tab. Staff manage documents in Files, so they are sent there. */
export default function DocumentsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/documents"
      searchParams={searchParams}
      title="Documents"
      empty={{
        icon: FileText,
        title: 'No documents yet',
        description:
          'Contracts, monthly reports and strategy files appear here, ready to download.',
      }}
      clientView={({ raw }) => <PortalDocumentsLoader raw={raw} />}
      staff={{ render: ({ raw }) => redirect(filesHref('shared', raw)) }}
    />
  )
}
