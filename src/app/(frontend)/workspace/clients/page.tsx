import { Building2 } from 'lucide-react'
import type { Metadata } from 'next'

import { ClientsLoader } from '@/components/manage/tabs/loaders'
import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Clients' }

export default function ClientsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/clients"
      searchParams={searchParams}
      staffOnly
      title="Clients"
      empty={{
        icon: Building2,
        title: 'No clients yet',
        description: 'Each client gets a login and a 30-day calendar when you add them.',
      }}
      staff={{
        render: ({ raw }) => <ClientsLoader raw={raw} />,
      }}
    />
  )
}
