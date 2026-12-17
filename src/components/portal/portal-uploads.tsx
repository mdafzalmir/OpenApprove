'use client'

import { CircleCheck, Inbox, LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'

import { EmptyState } from '@/components/common/empty-state'
import { Day, Pill } from '@/components/manage/bits'
import { FileTile } from '@/components/manage/file-tile'
import { ListPanel } from '@/components/manage/list-panel'
import { Pager } from '@/components/manage/list-toolbar'
import { RecordList } from '@/components/manage/record-list'
import { UploadButton } from '@/components/manage/upload-button'
import { Button } from '@/components/ui/button'
import { useQuickAction } from '@/hooks/use-quick-action'
import {
  finalizeClientAssetAction,
  markRequestDoneAction,
} from '@/server/controllers/portal/portal.actions'
import type { PortalRequestsDTO } from '@/server/controllers/portal/portal.queries'
import type { AssetRequestDTO } from '@/server/dto'

import { DueChip } from './bits'

const NO_STORAGE =
  'Uploads are paused right now. Please send the files to the team on WhatsApp or email, or try again later.'

/**
 * Client Uploads, laid out like the staff Files tab: open requests in one list (each takes
 * several files at once), finished requests in a second list below.
 */
export function PortalUploads({ data }: { data: PortalRequestsDTO }) {
  const open = data.list.items.filter((r) => r.status === 'Open')
  const done = data.list.items.filter((r) => r.status !== 'Open')

  return (
    <div className="grid gap-4">
      <ListPanel
        title="File requests"
        count={open.length}
        footer={
          data.list.pageCount > 1 ? (
            <Pager page={data.list.page} pageCount={data.list.pageCount} className="mt-0" />
          ) : undefined
        }
      >
        {open.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="Nothing needed right now"
            description="When the team needs photos, videos or logos from you, the request shows up here with a due date."
            className="rounded-none border-0 bg-transparent py-12"
          />
        ) : (
          <ul className="divide-y divide-line">
            {open.map((r) => (
              <li key={r.id}>
                <OpenRequest request={r} data={data} />
              </li>
            ))}
          </ul>
        )}
      </ListPanel>

      {done.length > 0 ? (
        <ListPanel title="Done" count={done.length}>
          <RecordList
            bare
            rows={done}
            rowKey={(r) => r.id}
            columns={[
              {
                key: 'title',
                header: 'Request',
                cell: (r) => <span className="font-medium text-ink">{r.title}</span>,
              },
              { key: 'due', header: 'Due', cell: (r) => <Day ymd={r.dueDate} /> },
              {
                key: 'files',
                header: 'Files',
                cell: (r) => <span className="tabular-nums">{r.uploads.length}</span>,
              },
              { key: 'status', header: 'Status', cell: () => <Pill tone="mint">Done</Pill> },
            ]}
            empty={{
              icon: Inbox,
              title: 'Nothing finished yet',
              description: 'Requests you complete move here.',
            }}
          />
        </ListPanel>
      ) : null}
    </div>
  )
}

function OpenRequest({ request, data }: { request: AssetRequestDTO; data: PortalRequestsDTO }) {
  const quick = useQuickAction()
  const key = `done-${request.id}`
  const sent = request.uploads.length
  const multiple = request.allowMultiple
  // A one-file request is complete once its file is in; the picker goes away.
  const canUpload = multiple || sent === 0

  return (
    <article className="grid gap-3 px-4 py-4 sm:px-5">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-sans text-base font-semibold text-ink">{request.title}</h3>
          <p className="text-xs text-muted-foreground">
            {multiple ? 'You can send several files' : 'One file needed'}
            {' · '}
            {sent > 0 ? `${sent} sent so far` : 'nothing sent yet'}
          </p>
        </div>
        <DueChip dueDate={request.dueDate} today={data.today} />
      </header>

      {request.instructions ? (
        <p className="rounded-xl bg-ice/50 px-3 py-2.5 text-sm whitespace-pre-wrap text-ink">
          {request.instructions}
        </p>
      ) : null}

      {sent > 0 ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
          {request.uploads.map((f) => (
            <FileTile key={f.id} file={f} />
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap items-start gap-3">
        {canUpload ? (
          <UploadButton
            multiple={multiple}
            target="media"
            clientId={data.clientId}
            label={multiple ? (sent > 0 ? 'Add more files' : 'Choose files') : 'Choose a file'}
            storageReady={data.storageReady}
            unavailableMessage={NO_STORAGE}
            finalize={(objectKey) =>
              finalizeClientAssetAction({ key: objectKey, assetRequestId: request.id })
            }
            onAllDone={(saved) =>
              toast.success(
                saved === 1 ? 'File sent. Thank you!' : `${saved} files sent. Thank you!`,
              )
            }
            className="min-w-0 flex-1"
          />
        ) : (
          <p className="min-w-0 flex-1 self-center text-sm text-muted-foreground">
            Your file is in. Tap the button to let the team know you&apos;re done.
          </p>
        )}
        {/* Shown once something was sent, or when uploads are off and files went another way. */}
        {sent > 0 || !data.storageReady ? (
          <Button
            type="button"
            disabled={quick.isPending(key)}
            className="press h-11 rounded-xl bg-mint px-5 text-white hover:bg-mint/90"
            onClick={() =>
              quick.run(
                key,
                () => markRequestDoneAction(request.id),
                'Thanks! The team has been told.',
              )
            }
          >
            {quick.isPending(key) ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <CircleCheck className="size-4" aria-hidden />
            )}
            I&apos;ve sent everything
          </Button>
        ) : null}
      </div>
    </article>
  )
}
