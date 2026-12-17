import { Settings } from 'lucide-react'
import type { Metadata } from 'next'

import { SettingsLoader } from '@/components/manage/tabs/loaders'
import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Settings' }

export default function SettingsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/settings"
      searchParams={searchParams}
      staffOnly
      title="Settings"
      empty={{
        icon: Settings,
        title: 'Settings',
        description: 'Agency details, packages and activity.',
      }}
      staff={{ render: ({ raw }) => <SettingsLoader raw={raw} /> }}
    />
  )
}
