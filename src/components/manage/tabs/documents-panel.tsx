'use client'

import { Download, FileText } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCreateParam } from '@/hooks/use-create-param'
import { formatBytes } from '@/lib/constants/uploads'
import {
  deleteDocumentAction,
  finalizeDocumentAction,
  renameDocumentAction,
} from '@/server/controllers/files/files.actions'
import type { DocumentsTabDTO } from '@/server/controllers/files/files.queries'
import type { DocumentDTO } from '@/server/dto'

import { AddButton, Hidden, Timestamp } from '../bits'
import { ConfirmDialog, DeleteButton } from '../confirm-dialog'
import { TextField } from '../fields'
import { FormDialog } from '../form-dialog'
import { ListPanel } from '../list-panel'
import { ListToolbar, Pager } from '../list-toolbar'
import { RecordList } from '../record-list'
import { UploadButton } from '../upload-button'

/** Files → "Share to client": contracts, plans and reports (download only for them). */
export function DocumentsPanel({
  data,
  clientId,
  heading,
}: {
  data: DocumentsTabDTO
  clientId: number
  heading: ReactNode
}) {
  const [createOpen, setCreateOpen] = useCreateParam('document')
  const [editingId, setEditingId] = useState<number | null>(null)
  const editing = data.list.items.find((d) => d.id === editingId) ?? null
  const add = <AddButton label="Upload document" onClick={() => setCreateOpen(true)} />

  return (
    <>
      <ListPanel
        heading={heading}
        action={add}
        toolbar={
          <ListToolbar
            searchPlaceholder="Search documents"
            total={data.list.total}
            className="mb-0"
          />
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
          rowKey={(d) => d.id}
          onOpen={(d) => setEditingId(d.id)}
          columns={[
            {
              key: 'title',
              header: 'Document',
              cell: (d) => (
                <span className="grid">
                  <span className="font-medium text-ink">{d.title}</span>
                  <span className="text-xs text-muted-foreground">{d.filename}</span>
                </span>
              ),
            },
            {
              key: 'size',
              header: 'Size',
              cell: (d) => (
                <span className="tabular-nums">{d.filesize ? formatBytes(d.filesize) : '—'}</span>
              ),
            },
            {
              key: 'added',
              header: 'Added',
              cell: (d) => <Timestamp iso={d.createdAt} />,
              hideOnMobile: true,
            },
          ]}
          actions={(d) =>
            d.url ? (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="press h-10 rounded-lg bg-white"
              >
                <a href={d.url} download>
                  <Download className="size-4" aria-hidden /> Download
                </a>
              </Button>
            ) : null
          }
          empty={{
            icon: FileText,
            title: 'No documents yet',
            description: 'Contracts, content plans and reports you share with the client go here.',
            action: add,
          }}
        />
      </ListPanel>

      <UploadDocumentDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        clientId={clientId}
        storageReady={data.storageReady}
      />
      {editing ? (
        <EditDocumentDialog key={editing.id} doc={editing} onClose={() => setEditingId(null)} />
      ) : null}
    </>
  )
}

/** Name it, pick the file: it uploads straight to storage and appears in the list. */
function UploadDocumentDialog({
  open,
  onOpenChange,
  clientId,
  storageReady,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  clientId: number
  storageReady: boolean
}) {
  const [title, setTitle] = useState('')
  const trimmed = title.trim()

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) setTitle('')
      }}
    >
      <DialogContent className="rounded-2xl border-line sm:max-w-lg">
        <DialogHeader className="text-left">
          <DialogTitle className="font-display text-2xl text-teal">Upload document</DialogTitle>
          <DialogDescription>
            The client can open and download it. Only you can change or delete it.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-1.5">
          <Label htmlFor="doc-title">Title</Label>
          <Input
            id="doc-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={160}
            placeholder="e.g. December content plan"
            className="h-11 bg-white"
          />
        </div>
        {trimmed ? (
          <UploadButton
            target="documents"
            clientId={clientId}
            label="Choose file"
            storageReady={storageReady}
            finalize={(key) => finalizeDocumentAction({ key, clientId, title: trimmed })}
            onDone={() => {
              toast.success('Document uploaded')
              setTitle('')
              onOpenChange(false)
            }}
          />
        ) : (
          <p className="text-sm text-muted-foreground">Type a title, then choose the file.</p>
        )}
      </DialogContent>
    </Dialog>
  )
}

function EditDocumentDialog({ doc, onClose }: { doc: DocumentDTO; onClose: () => void }) {
  const [confirming, setConfirming] = useState(false)
  return (
    <>
      <FormDialog
        open
        onOpenChange={(open) => !open && onClose()}
        title={doc.title}
        description={doc.filename ?? undefined}
        action={renameDocumentAction}
        successMessage="Document renamed"
        submitLabel="Save"
        footerStart={<DeleteButton onClick={() => setConfirming(true)} />}
      >
        <Hidden name="id" value={doc.id} />
        <TextField label="Title" name="title" defaultValue={doc.title} required />
        {doc.url ? (
          <Button asChild variant="outline" className="h-11 justify-self-start bg-white">
            <a href={doc.url} target="_blank" rel="noreferrer">
              <Download className="size-4" aria-hidden /> Open file
            </a>
          </Button>
        ) : null}
      </FormDialog>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Delete “${doc.title}”?`}
        description="The file is removed from storage and the client can no longer download it."
        successMessage="Document deleted"
        onConfirm={() => deleteDocumentAction(doc.id)}
        onDone={onClose}
      />
    </>
  )
}
