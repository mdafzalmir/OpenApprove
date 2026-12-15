import { ListChecks } from 'lucide-react'
import type { Metadata } from 'next'

import { TabScaffold, type SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Tasks' }

export default function TasksPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TabScaffold
      path="/workspace/tasks"
      searchParams={searchParams}
      needsClient
      title="Tasks"
      description={(v) =>
        v.session.role === 'client' ? 'What we are working on, and anything we need from you.' : `To-dos for ${v.selectedClient?.name}.`
      }
      empty={{
        icon: ListChecks,
        title: 'No tasks yet',
        description: 'Shared to-dos with due dates show up here. Tick off the ones assigned to you.',
      }}
    />
  )
}
