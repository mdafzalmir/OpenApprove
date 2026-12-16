'use client'

import { CircleAlert, CircleCheck, LoaderCircle, Upload, X } from 'lucide-react'
import { useRef } from 'react'

import { Button } from '@/components/ui/button'
import { useUploader } from '@/hooks/use-uploader'
import { DOCUMENT_MIME_TYPES, MEDIA_MIME_TYPES, UPLOAD_MAX_BYTES, formatBytes, type UploadCollection } from '@/lib/constants/uploads'
import { cn } from '@/lib/utils'
import type { ActionResult } from '@/server/action-result'

interface Props<T> {
  target: UploadCollection
  clientId: number | null
  label: string
  finalize: (key: string) => Promise<ActionResult<T>>
  onDone?: (data: T) => void
  /** False when R2 is not configured. */
  storageReady: boolean
  /** Shown instead of the button when no client is chosen. */
  needClientMessage?: string
  className?: string
}

const ACCEPT: Record<UploadCollection, string> = {
  media: MEDIA_MIME_TYPES.join(','),
  documents: DOCUMENT_MIME_TYPES.join(','),
}

/** Pick a file → direct upload with a progress bar and Cancel. */
export function UploadButton<T>({ target, clientId, label, finalize, onDone, storageReady, needClientMessage, className }: Props<T>) {
  const inputRef = useRef<HTMLInputElement>(null)
  const { state, start, cancel, busy } = useUploader({ target, finalize, onDone })

  if (!storageReady) {
    return (
      <p className={cn('rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900', className)}>
        File storage is not set up yet, so uploads are off. Add the R2 settings from docs/cloudflare-r2.md and restart the app.
      </p>
    )
  }
  if (clientId === null) {
    return <p className={cn('text-sm text-muted-foreground', className)}>{needClientMessage ?? 'Choose a client first.'}</p>
  }

  return (
    <div className={cn('grid gap-2', className)}>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT[target]}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) start(file, clientId)
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          className="press h-11 rounded-xl bg-white"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? <LoaderCircle className="size-4 animate-spin text-mint" aria-hidden /> : <Upload className="size-4" aria-hidden />}
          {label}
        </Button>
        <span className="text-xs text-muted-foreground">Up to {formatBytes(UPLOAD_MAX_BYTES)}</span>
      </div>

      {state.status !== 'idle' ? (
        <div className="rounded-xl border border-line bg-white px-3 py-2.5" aria-live="polite">
          <div className="flex items-center gap-2 text-sm">
            {state.status === 'error' ? (
              <CircleAlert className="size-4 shrink-0 text-destructive" aria-hidden />
            ) : state.status === 'done' ? (
              <CircleCheck className="size-4 shrink-0 text-mint" aria-hidden />
            ) : (
              <LoaderCircle className="size-4 shrink-0 animate-spin text-mint" aria-hidden />
            )}
            <span className="min-w-0 flex-1 truncate">{state.fileName}</span>
            {state.status === 'uploading' ? (
              <>
                <span className="text-xs text-muted-foreground tabular-nums">{state.progress}%</span>
                <Button type="button" size="icon-sm" variant="ghost" aria-label="Cancel upload" onClick={cancel}>
                  <X className="size-4" />
                </Button>
              </>
            ) : null}
            {state.status === 'saving' ? <span className="text-xs text-muted-foreground">Saving…</span> : null}
          </div>
          {state.status === 'uploading' || state.status === 'saving' ? (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-mint transition-[width] duration-500" style={{ width: `${state.progress}%` }} />
            </div>
          ) : null}
          {state.error ? <p className="mt-1 text-sm text-destructive">{state.error}</p> : null}
        </div>
      ) : null}
    </div>
  )
}
