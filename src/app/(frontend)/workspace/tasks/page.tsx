import { ListChecks } from 'lucide-react'
import type { Metadata } from 'next'

import { TasksLoader } from '@/components/manage/tabs/loaders'
import { PortalTasksLoader } from '@/components/portal/loaders'
import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Tasks' }

export default function TasksPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/tasks"
      searchParams={searchParams}
      needsClient
      title="Tasks"
      empty={{
        icon: ListChecks,
        title: 'No tasks yet',
        description:
          'Shared to-dos with due dates show up here. Tick off the ones assigned to you.',
      }}
      clientView={({ raw }) => <PortalTasksLoader raw={raw} />}
      staff={{
        render: ({ clientId, raw }) =>
          clientId === null ? null : <TasksLoader clientId={clientId} raw={raw} />,
      }}
    />
  )
}
