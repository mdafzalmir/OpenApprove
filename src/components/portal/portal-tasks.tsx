'use client'

import { ListChecks, LoaderCircle } from 'lucide-react'

import { Day, Pill } from '@/components/manage/bits'
import { ListPanel } from '@/components/manage/list-panel'
import { Pager } from '@/components/manage/list-toolbar'
import { RecordList } from '@/components/manage/record-list'
import { Checkbox } from '@/components/ui/checkbox'
import { useQuickAction } from '@/hooks/use-quick-action'
import { cn } from '@/lib/utils'
import { setMyTaskStatusAction } from '@/server/controllers/portal/portal.actions'
import type { PortalTasksDTO } from '@/server/controllers/portal/portal.queries'

import { DueChip } from './bits'

/**
 * Client Tasks, laid out like the staff list: open first, then done. The client ticks their
 * own tasks; tasks the team does are listed read-only so the client sees progress.
 */
export function PortalTasks({ data }: { data: PortalTasksDTO }) {
  const quick = useQuickAction()

  return (
    <ListPanel
      title="Tasks"
      count={data.list.total}
      footer={
        data.list.pageCount > 1 ? (
          <Pager page={data.list.page} pageCount={data.list.pageCount} className="mt-0" />
        ) : undefined
      }
    >
      <RecordList
        bare
        rows={data.list.items}
        rowKey={(t) => t.id}
        columns={[
          {
            key: 'title',
            header: 'Task',
            cell: (t) => (
              <span
                className={cn(
                  'font-medium text-ink',
                  t.status === 'Done' && 'text-muted-foreground line-through',
                )}
              >
                {t.title}
              </span>
            ),
          },
          {
            key: 'due',
            header: 'Due',
            cell: (t) =>
              t.status === 'Done' ? (
                <Day ymd={t.dueDate} />
              ) : (
                <DueChip dueDate={t.dueDate} today={data.today} />
              ),
          },
          {
            key: 'owner',
            header: 'Who',
            cell: (t) => (
              <Pill tone={t.owner === 'client' ? 'sky' : 'ice'}>
                {t.owner === 'client' ? 'You' : 'Team'}
              </Pill>
            ),
          },
        ]}
        actions={(t) => {
          if (t.owner !== 'client') return null
          const key = `task-${t.id}`
          const done = t.status === 'Done'
          return (
            <label className="flex h-11 cursor-pointer items-center gap-2 px-2 text-sm text-muted-foreground">
              {quick.isPending(key) ? (
                <LoaderCircle className="size-5 animate-spin text-mint" aria-label="Saving" />
              ) : (
                <Checkbox
                  checked={done}
                  onCheckedChange={() =>
                    quick.run(
                      key,
                      () => setMyTaskStatusAction(t.id, done ? 'To do' : 'Done'),
                      done ? 'Moved back to To do' : 'Done, thank you!',
                    )
                  }
                  aria-label={done ? `Mark “${t.title}” as not done` : `Mark “${t.title}” as done`}
                  className="size-5"
                />
              )}
              Done
            </label>
          )
        }}
        empty={{
          icon: ListChecks,
          title: 'No tasks yet',
          description:
            'Shared to-dos with due dates show up here. Tick off the ones assigned to you.',
        }}
      />
    </ListPanel>
  )
}
