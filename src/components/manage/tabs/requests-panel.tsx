'use client'

import { Inbox, LoaderCircle } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { useCreateParam } from '@/hooks/use-create-param'
import { useQuickAction } from '@/hooks/use-quick-action'
import { ASSET_REQUEST_STATUSES } from '@/lib/constants/content'
import { ASSET_REQUEST_ALLOW_MULTIPLE_DEFAULT } from '@/lib/constants/manage'
import { deleteMediaAction } from '@/server/controllers/files/files.actions'
import {
  createRequestAction,
  deleteRequestAction,
  setRequestStatusAction,
  updateRequestAction,
} from '@/server/controllers/requests/requests.actions'
import type { RequestsTabDTO } from '@/server/controllers/files/files.queries'
import type { AssetRequestDTO } from '@/server/dto'

import { AddButton, Day, Hidden, Pill } from '../bits'
import { ConfirmDialog, DeleteButton } from '../confirm-dialog'
import { FileTile } from '../file-tile'
import { CheckboxField, FieldRow, SelectField, TextAreaField, TextField } from '../fields'
import { FormDialog } from '../form-dialog'
import { ListPanel } from '../list-panel'
import { FilterChips, ListToolbar, Pager } from '../list-toolbar'
import { RecordList } from '../record-list'

const statusOptions = ASSET_REQUEST_STATUSES.map((s) => ({
  value: s,
  label: s === 'Fulfilled' ? 'Done' : s,
}))

/** Files → "From the client": asset requests. The client's uploads show inside each request. */
export function RequestsPanel({
  data,
  clientId,
  heading,
}: {
  data: RequestsTabDTO
  clientId: number
  heading: ReactNode
}) {
  const [createOpen, setCreateOpen] = useCreateParam('request')
  const [editingId, setEditingId] = useState<number | null>(null)
  const editing = data.list.items.find((r) => r.id === editingId) ?? null
  const quick = useQuickAction()
  const add = <AddButton label="Create asset request" onClick={() => setCreateOpen(true)} />

  return (
    <>
      <ListPanel
        heading={heading}
        action={add}
        toolbar={
          <ListToolbar searchPlaceholder="Search requests" total={data.list.total} className="mb-0">
            <FilterChips
              param="status"
              label="Filter by status"
              allLabel="All"
              options={statusOptions}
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
          rowKey={(r) => r.id}
          onOpen={(r) => setEditingId(r.id)}
          columns={[
            {
              key: 'title',
              header: 'Request',
              cell: (r) => (
                <span className="grid">
                  <span className="font-medium text-ink">{r.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {r.allowMultiple ? 'Several files' : 'One file'}
                  </span>
                </span>
              ),
            },
            { key: 'due', header: 'Due', cell: (r) => <Day ymd={r.dueDate} /> },
            {
              key: 'status',
              header: 'Status',
              cell: (r) => (
                <Pill tone={r.status === 'Open' ? 'amber' : 'mint'}>
                  {r.status === 'Open' ? 'Open' : 'Done'}
                </Pill>
              ),
            },
            {
              key: 'files',
              header: 'Files',
              cell: (r) => <span className="tabular-nums">{r.uploads.length}</span>,
            },
          ]}
          actions={(r) => {
            const key = `req-${r.id}`
            const open = r.status === 'Open'
            return (
              <Button
                variant="outline"
                size="sm"
                className="press h-10 rounded-lg bg-white"
                disabled={quick.isPending(key)}
                onClick={() =>
                  quick.run(
                    key,
                    () => setRequestStatusAction(r.id, open ? 'Fulfilled' : 'Open'),
                    open ? 'Marked done' : 'Reopened',
                  )
                }
              >
                {quick.isPending(key) ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : null}
                {open ? 'Mark done' : 'Reopen'}
              </Button>
            )
          }}
          empty={{
            icon: Inbox,
            title: 'No asset requests',
            description:
              'Ask the client for photos, logos or videos. They upload straight into the request.',
            action: add,
          }}
        />
      </ListPanel>

      <FormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create asset request"
        description="The client sees it under Uploads and can send files right away."
        action={createRequestAction}
        successMessage="Request sent to the client"
        submitLabel="Create request"
      >
        <RequestFields clientId={clientId} defaultDate={data.defaultDate} />
        <Hidden name="status" value="Open" />
      </FormDialog>

      {editing ? (
        <EditRequestDialog
          key={editing.id}
          request={editing}
          clientId={clientId}
          onClose={() => setEditingId(null)}
        />
      ) : null}
    </>
  )
}

function RequestFields({
  clientId,
  request,
  defaultDate,
}: {
  clientId: number
  request?: AssetRequestDTO
  defaultDate?: string
}) {
  return (
    <>
      <Hidden name="clientId" value={clientId} />
      <TextField
        label="What do you need?"
        name="title"
        defaultValue={request?.title ?? ''}
        required
        placeholder="e.g. 10 photos of the new menu"
      />
      <TextField
        label="Due date"
        name="dueDate"
        type="date"
        defaultValue={request?.dueDate ?? defaultDate ?? ''}
        required
      />
      <TextAreaField
        label="Instructions"
        name="instructions"
        rows={3}
        defaultValue={request?.instructions ?? ''}
        draftKey={request ? `request-${request.id}` : `new-request-${clientId}`}
        hint="Sizes, angles, anything that helps the client."
      />
      <CheckboxField
        label="Client can upload several files"
        name="allowMultiple"
        defaultChecked={request?.allowMultiple ?? ASSET_REQUEST_ALLOW_MULTIPLE_DEFAULT}
        hint="Leave on for photos, videos or a set of assets. Turn off when you need exactly one file, such as a logo."
      />
    </>
  )
}

function EditRequestDialog({
  request,
  clientId,
  onClose,
}: {
  request: AssetRequestDTO
  clientId: number
  onClose: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  const [removing, setRemoving] = useState<number | null>(null)

  return (
    <>
      <FormDialog
        open
        onOpenChange={(open) => !open && onClose()}
        title={request.title}
        action={updateRequestAction}
        successMessage="Request saved"
        submitLabel="Save"
        footerStart={<DeleteButton onClick={() => setConfirming(true)} />}
        after={
          <section className="mt-2 grid gap-3 border-t border-line pt-4">
            <h3 className="font-sans text-sm font-semibold text-ink">Files from the client</h3>
            {request.uploads.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {request.uploads.map((f) => (
                  <FileTile key={f.id} file={f} onRemove={() => setRemoving(f.id)} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">Nothing uploaded yet.</p>
            )}
          </section>
        }
      >
        <Hidden name="id" value={request.id} />
        <RequestFields clientId={clientId} request={request} />
        <FieldRow>
          <SelectField
            label="Status"
            name="status"
            defaultValue={request.status}
            options={statusOptions}
          />
        </FieldRow>
      </FormDialog>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete “${request.title}”?`}
        description="The request is removed. Files the client already sent are kept."
        successMessage="Request deleted"
        onConfirm={() => deleteRequestAction(request.id)}
        onDone={onClose}
      />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Delete this file?"
        description="It is removed from storage for everyone."
        successMessage="File deleted"
        onConfirm={() => deleteMediaAction(removing ?? 0)}
      />
    </>
  )
}
