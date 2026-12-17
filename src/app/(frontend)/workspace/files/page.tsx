import { FolderOpen } from 'lucide-react'
import type { Metadata } from 'next'

import { FilesLoader } from '@/components/manage/tabs/loaders'
import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Files' }

export default function FilesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/files"
      searchParams={searchParams}
      staffOnly
      needsClient
      title="Files"
      empty={{
        icon: FolderOpen,
        title: 'Files',
        description: 'Asset requests and shared documents.',
      }}
      staff={{
        render: ({ clientId, raw }) =>
          clientId === null ? null : <FilesLoader clientId={clientId} raw={raw} />,
      }}
    />
  )
}
