'use client'

import { ListChecks, LoaderCircle } from 'lucide-react'
import { useState } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { useCreateParam } from '@/hooks/use-create-param'
import { useQuickAction } from '@/hooks/use-quick-action'
import { TASK_OWNERS, TASK_STATUSES, type TaskOwner } from '@/lib/constants/content'
import { cn } from '@/lib/utils'
import {
  createTaskAction,
  deleteTaskAction,
  setTaskStatusAction,
  updateTaskAction,
} from '@/server/controllers/tasks/tasks.actions'
import type { TasksTabDTO } from '@/server/controllers/tasks/tasks.queries'
import type { TaskDTO } from '@/server/dto'

import { AddButton, Day, Hidden, Pill } from '../bits'
import { ConfirmDialog, DeleteButton } from '../confirm-dialog'
import { FieldRow, SelectField, TextField } from '../fields'
import { FormDialog } from '../form-dialog'
import { ListPanel } from '../list-panel'
import { FilterChips, FilterSelect, ListToolbar, Pager } from '../list-toolbar'
import { RecordList } from '../record-list'

const OWNER_LABEL: Record<TaskOwner, string> = { agency: 'Us', client: 'Client' }
const ownerOptions = TASK_OWNERS.map((o) => ({ value: o, label: OWNER_LABEL[o] }))
const statusOptions = TASK_STATUSES.map((s) => ({ value: s, label: s }))

/** Staff Tasks tab: to-dos for the agency or the client. Tick to finish, tap to edit. */
export function TasksTab({ data, clientId }: { data: TasksTabDTO; clientId: number }) {
  const [createOpen, setCreateOpen] = useCreateParam('task')
  const [editingId, setEditingId] = useState<number | null>(null)
  const editing = data.list.items.find((t) => t.id === editingId) ?? null
  const quick = useQuickAction()
  const add = <AddButton label="Add task" onClick={() => setCreateOpen(true)} />

  return (
    <>
      <ListPanel
        title="Tasks"
        count={data.list.total}
        action={add}
        toolbar={
          <ListToolbar
            searchPlaceholder="Search tasks"
            total={data.list.total}
            showCount={false}
            className="mb-0"
          >
            <FilterChips
              param="status"
              label="Filter by status"
              allLabel="All"
              options={statusOptions}
            />
            <FilterSelect
              param="owner"
              label="Filter by owner"
              allLabel="Everyone"
              options={ownerOptions}
            />
          </ListToolbar>
        }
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
          onOpen={(t) => setEditingId(t.id)}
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
            { key: 'due', header: 'Due', cell: (t) => <Day ymd={t.dueDate} /> },
            {
              key: 'owner',
              header: 'Who',
              cell: (t) => (
                <Pill tone={t.owner === 'client' ? 'sky' : 'ice'}>{OWNER_LABEL[t.owner]}</Pill>
              ),
            },
          ]}
          actions={(t) => {
            const key = `task-${t.id}`
            const done = t.status === 'Done'
            return (
              <label className="flex h-11 cursor-pointer items-center gap-2 px-2 text-sm text-muted-foreground">
                {quick.isPending(key) ? (
                  <LoaderCircle className="size-5 animate-spin text-mint" aria-label="Saving" />
                ) : (
                  <Checkbox
                    checked={done}
                    disabled={quick.isPending(key)}
                    onCheckedChange={() =>
                      quick.run(
                        key,
                        () => setTaskStatusAction(t.id, done ? 'To do' : 'Done'),
                        done ? 'Moved back to To do' : 'Done',
                      )
                    }
                    aria-label={
                      done ? `Mark “${t.title}” as not done` : `Mark “${t.title}” as done`
                    }
                    className="size-5"
                  />
                )}
                Done
              </label>
            )
          }}
          empty={{
            icon: ListChecks,
            title: 'No tasks',
            description: 'Keep track of what you or the client still need to do.',
            action: add,
          }}
        />
      </ListPanel>

      <FormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Add task"
        action={createTaskAction}
        successMessage="Task added"
        submitLabel="Add task"
      >
        <TaskFields clientId={clientId} defaultDate={data.defaultDate} />
        <Hidden name="status" value="To do" />
      </FormDialog>

      {editing ? (
        <EditTaskDialog
          key={editing.id}
          task={editing}
          clientId={clientId}
          onClose={() => setEditingId(null)}
        />
      ) : null}
    </>
  )
}

function TaskFields({
  clientId,
  task,
  defaultDate,
}: {
  clientId: number
  task?: TaskDTO
  defaultDate?: string
}) {
  return (
    <>
      <Hidden name="clientId" value={clientId} />
      <TextField
        label="Task"
        name="title"
        defaultValue={task?.title ?? ''}
        required
        placeholder="e.g. Send brand guidelines"
      />
      <FieldRow>
        <TextField
          label="Due date"
          name="dueDate"
          type="date"
          defaultValue={task?.dueDate ?? defaultDate ?? ''}
          required
        />
        <SelectField
          label="Who does it"
          name="owner"
          defaultValue={task?.owner ?? 'agency'}
          options={ownerOptions}
          hint="Client tasks show in the client's Tasks tab."
        />
      </FieldRow>
    </>
  )
}

function EditTaskDialog({
  task,
  clientId,
  onClose,
}: {
  task: TaskDTO
  clientId: number
  onClose: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  return (
    <>
      <FormDialog
        open
        onOpenChange={(open) => !open && onClose()}
        title={task.title}
        action={updateTaskAction}
        successMessage="Task saved"
        submitLabel="Save"
        footerStart={<DeleteButton onClick={() => setConfirming(true)} />}
      >
        <Hidden name="id" value={task.id} />
        <TaskFields clientId={clientId} task={task} />
        <SelectField
          label="Status"
          name="status"
          defaultValue={task.status}
          options={statusOptions}
        />
      </FormDialog>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete “${task.title}”?`}
        description="This can't be undone."
        successMessage="Task deleted"
        onConfirm={() => deleteTaskAction(task.id)}
        onDone={onClose}
      />
    </>
  )
}
