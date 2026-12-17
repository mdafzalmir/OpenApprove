'use client'

import { CircleAlert, CircleCheck, Clock, LoaderCircle, Upload, X } from 'lucide-react'
import { useRef, useState, type DragEvent } from 'react'

import { Button } from '@/components/ui/button'
import { useUploader, type UploadItem } from '@/hooks/use-uploader'
import {
  DOCUMENT_MIME_TYPES,
  MEDIA_MIME_TYPES,
  UPLOAD_MAX_BYTES,
  UPLOAD_MAX_FILES_PER_BATCH,
  formatBytes,
  type UploadCollection,
} from '@/lib/constants/uploads'
import { cn } from '@/lib/utils'
import type { ActionResult } from '@/server/action-result'

interface Props<T> {
  target: UploadCollection
  clientId: number | null
  label: string
  finalize: (key: string) => Promise<ActionResult<T>>
  /** After each file is saved. */
  onDone?: (data: T) => void
  /** After a batch finishes, with the number of files saved. */
  onAllDone?: (saved: number) => void
  /** Pick or drop several files at once; they upload one after another. */
  multiple?: boolean
  /** False when R2 is not configured. */
  storageReady: boolean
  /** Shown instead of the button when no client is chosen. */
  needClientMessage?: string
  /** Shown instead of the button when storage is off (defaults to the setup hint for staff). */
  unavailableMessage?: string
  className?: string
}

const ACCEPT: Record<UploadCollection, string> = {
  media: MEDIA_MIME_TYPES.join(','),
  documents: DOCUMENT_MIME_TYPES.join(','),
}

/**
 * Pick files → direct upload with a progress bar and Cancel per file. With `multiple`, the
 * button sits in a drop area so files can also be dragged in from the computer.
 */
export function UploadButton<T>({
  target,
  clientId,
  label,
  finalize,
  onDone,
  onAllDone,
  multiple = false,
  storageReady,
  needClientMessage,
  unavailableMessage,
  className,
}: Props<T>) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const { items, start, cancel, clearFinished, busy } = useUploader({
    target,
    finalize,
    onDone,
    onAllDone,
  })

  if (!storageReady) {
    return (
      <p
        className={cn(
          'rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900',
          className,
        )}
      >
        {unavailableMessage ??
          'File storage is not set up yet, so uploads are off. Add the R2 settings from docs/cloudflare-r2.md and restart the app.'}
      </p>
    )
  }
  if (clientId === null) {
    return (
      <p className={cn('text-sm text-muted-foreground', className)}>
        {needClientMessage ?? 'Choose a client first.'}
      </p>
    )
  }

  const add = (files: FileList | null) => {
    const list = files ? Array.from(files) : []
    if (list.length > 0) start(multiple ? list : list.slice(0, 1), clientId)
  }
  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDragging(false)
    add(e.dataTransfer.files)
  }
  const finished = items.filter((i) => i.status === 'done' || i.status === 'error').length

  const button = (
    <Button
      type="button"
      variant="outline"
      className="press h-11 rounded-xl bg-white"
      disabled={busy && !multiple}
      onClick={() => inputRef.current?.click()}
    >
      {busy ? (
        <LoaderCircle className="size-4 animate-spin text-mint" aria-hidden />
      ) : (
        <Upload className="size-4" aria-hidden />
      )}
      {label}
    </Button>
  )

  return (
    <div className={cn('grid gap-2', className)}>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT[target]}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          add(e.target.files)
          e.target.value = ''
        }}
      />
      {multiple ? (
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'flex flex-wrap items-center gap-3 rounded-xl border border-dashed px-3 py-3 transition-colors',
            dragging ? 'border-mint bg-mint/5' : 'border-line bg-paper/50',
          )}
        >
          {button}
          <span className="text-xs text-muted-foreground">
            <span className="hidden nav:inline">or drag files here · </span>
            up to {UPLOAD_MAX_FILES_PER_BATCH} at a time, {formatBytes(UPLOAD_MAX_BYTES)} each
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {button}
          <span className="text-xs text-muted-foreground">
            Up to {formatBytes(UPLOAD_MAX_BYTES)}
          </span>
        </div>
      )}

      {items.length > 0 ? (
        <div className="rounded-xl border border-line bg-white" aria-live="polite">
          <ul className="divide-y divide-line">
            {items.map((item) => (
              <UploadRow key={item.id} item={item} onCancel={() => cancel(item.id)} />
            ))}
          </ul>
          {finished > 0 && !busy ? (
            <div className="flex justify-end border-t border-line px-2 py-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 text-muted-foreground"
                onClick={clearFinished}
              >
                Clear list
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function UploadRow({ item, onCancel }: { item: UploadItem; onCancel: () => void }) {
  const active = item.status === 'uploading' || item.status === 'saving'
  return (
    <li className="px-3 py-2.5">
      <div className="flex items-center gap-2 text-sm">
        {item.status === 'error' ? (
          <CircleAlert className="size-4 shrink-0 text-destructive" aria-hidden />
        ) : item.status === 'done' ? (
          <CircleCheck className="size-4 shrink-0 text-mint" aria-hidden />
        ) : item.status === 'queued' ? (
          <Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        ) : (
          <LoaderCircle className="size-4 shrink-0 animate-spin text-mint" aria-hidden />
        )}
        <span className="min-w-0 flex-1 truncate">{item.fileName}</span>
        {item.status === 'uploading' ? (
          <span className="text-xs text-muted-foreground tabular-nums">{item.progress}%</span>
        ) : null}
        {item.status === 'queued' ? (
          <span className="text-xs text-muted-foreground">Waiting</span>
        ) : null}
        {item.status === 'saving' ? (
          <span className="text-xs text-muted-foreground">Saving…</span>
        ) : null}
        {item.status === 'done' ? <span className="text-xs text-teal">Sent</span> : null}
        {item.status === 'uploading' || item.status === 'queued' ? (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Cancel ${item.fileName}`}
            onClick={onCancel}
          >
            <X className="size-4" />
          </Button>
        ) : null}
      </div>
      {active ? (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-mint transition-[width] duration-500"
            style={{ width: `${item.progress}%` }}
          />
        </div>
      ) : null}
      {item.error ? <p className="mt-1 text-sm text-destructive">{item.error}</p> : null}
    </li>
  )
}
