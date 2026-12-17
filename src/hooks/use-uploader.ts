'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { TIMING } from '@/lib/constants/timing'
import {
  DOCUMENT_MIME_TYPES,
  MEDIA_MIME_TYPES,
  UPLOAD_MAX_BYTES,
  UPLOAD_MAX_FILES_PER_BATCH,
  formatBytes,
  type UploadCollection,
} from '@/lib/constants/uploads'
import type { ActionResult } from '@/server/action-result'
import { abortUploadAction } from '@/server/controllers/files/files.actions'
import type { PresignedUploadDTO } from '@/server/dto'

import { useThrottle } from './use-throttle'

export type UploadStatus = 'queued' | 'uploading' | 'saving' | 'done' | 'error'

export interface UploadItem {
  /** Local id for keys and cancel. */
  id: string
  fileName: string
  status: UploadStatus
  /** 0–100 while uploading. */
  progress: number
  error: string | null
}

const ALLOWED: Record<UploadCollection, readonly string[]> = {
  media: MEDIA_MIME_TYPES,
  documents: DOCUMENT_MIME_TYPES,
}

/** Some browsers leave `type` empty for HEIC photos; fall back to the extension. */
function contentTypeOf(file: File): string {
  if (file.type) return file.type.toLowerCase()
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (ext === 'heic' || ext === 'heif') return `image/${ext}`
  return ''
}

/** Checks a file before anything is sent; returns a message for the person, or null. */
function precheck(file: File, target: UploadCollection): string | null {
  if (!ALLOWED[target].includes(contentTypeOf(file))) return "This file type isn't supported here."
  if (file.size > UPLOAD_MAX_BYTES) return `Files can be up to ${formatBytes(UPLOAD_MAX_BYTES)}.`
  if (file.size === 0) return 'This file is empty.'
  return null
}

type UploadOutcome<T> =
  { kind: 'done'; data: T } | { kind: 'error'; message: string } | { kind: 'cancelled' }

/**
 * One direct browser → R2 upload (steering 04): presign (server checks auth, rate limit, type,
 * size) → XHR PUT → `finalize` (server verifies the object and creates the record).
 * Cancelled or failed uploads are deleted right away.
 */
async function uploadOne<T>(args: {
  file: File
  clientId: number
  target: UploadCollection
  finalize: (key: string) => Promise<ActionResult<T>>
  onProgress: (progress: number) => void
  onSaving: () => void
  onXhr: (xhr: XMLHttpRequest | null) => void
}): Promise<UploadOutcome<T>> {
  const { file, clientId, target } = args
  let signed: PresignedUploadDTO
  try {
    const res = await fetch('/portal-api/uploads/presign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target,
        clientId,
        fileName: file.name,
        size: file.size,
        contentType: contentTypeOf(file),
      }),
    })
    const body = (await res.json()) as ActionResult<PresignedUploadDTO>
    if (!body.ok) return { kind: 'error', message: body.error.message }
    signed = body.data
  } catch {
    return {
      kind: 'error',
      message: "We couldn't start the upload. Check your connection and try again.",
    }
  }

  const putOk = await new Promise<boolean | 'cancelled'>((resolve) => {
    const xhr = new XMLHttpRequest()
    args.onXhr(xhr)
    xhr.open('PUT', signed.url)
    for (const [name, value] of Object.entries(signed.headers)) xhr.setRequestHeader(name, value)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) args.onProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300)
    xhr.onerror = () => resolve(false)
    xhr.onabort = () => resolve('cancelled')
    xhr.send(file)
  })
  args.onXhr(null)

  if (putOk !== true) {
    void abortUploadAction(signed.key)
    return putOk === 'cancelled'
      ? { kind: 'cancelled' }
      : { kind: 'error', message: 'The upload failed. Check your connection and try again.' }
  }

  args.onSaving()
  const result = await args.finalize(signed.key)
  if (!result.ok) {
    void abortUploadAction(signed.key)
    return { kind: 'error', message: result.error.message }
  }
  return { kind: 'done', data: result.data }
}

let nextId = 0
const localId = () => `upload-${++nextId}`

/**
 * Upload queue with per-file progress and cancel. Picking several files queues them; they
 * upload one after another (gentle on slow phone connections and on the presign rate limit).
 */
export function useUploader<T>(options: {
  target: UploadCollection
  /** Creates the record for an uploaded object key. */
  finalize: (key: string) => Promise<ActionResult<T>>
  /** After each file is saved. */
  onDone?: (data: T) => void
  /** After the queue empties, with how many files were saved in this run. */
  onAllDone?: (saved: number) => void
}) {
  const [items, setItems] = useState<UploadItem[]>([])
  const optionsRef = useRef(options)
  const queueRef = useRef<Array<{ id: string; file: File; clientId: number }>>([])
  const runningRef = useRef<{ id: string; xhr: XMLHttpRequest | null } | null>(null)
  const savedRef = useRef(0)
  useEffect(() => {
    optionsRef.current = options
  }, [options])

  const patch = useCallback((id: string, changes: Partial<UploadItem>) => {
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...changes } : i)))
  }, [])

  /** Works through the queue one file at a time; a second call while running does nothing. */
  const pump = useCallback(async () => {
    if (runningRef.current) return
    for (let next = queueRef.current.shift(); next; next = queueRef.current.shift()) {
      const { id } = next
      runningRef.current = { id, xhr: null }
      patch(id, { status: 'uploading', progress: 0 })
      const outcome = await uploadOne({
        file: next.file,
        clientId: next.clientId,
        target: optionsRef.current.target,
        finalize: (key) => optionsRef.current.finalize(key),
        onProgress: (progress) => patch(id, { progress }),
        onSaving: () => patch(id, { status: 'saving', progress: 100 }),
        onXhr: (xhr) => {
          if (runningRef.current) runningRef.current.xhr = xhr
        },
      })
      runningRef.current = null
      if (outcome.kind === 'done') {
        savedRef.current += 1
        patch(id, { status: 'done', progress: 100 })
        optionsRef.current.onDone?.(outcome.data)
      } else if (outcome.kind === 'error') {
        patch(id, { status: 'error', progress: 0, error: outcome.message })
      } else {
        setItems((list) => list.filter((i) => i.id !== id))
      }
    }
    const saved = savedRef.current
    savedRef.current = 0
    if (saved > 0) optionsRef.current.onAllDone?.(saved)
  }, [patch])

  const enqueue = (files: File[], clientId: number) => {
    const picked = files.slice(0, UPLOAD_MAX_FILES_PER_BATCH)
    const added: UploadItem[] = picked.map((file) => {
      const id = localId()
      const problem = precheck(file, optionsRef.current.target)
      if (!problem) queueRef.current.push({ id, file, clientId })
      return {
        id,
        fileName: file.name,
        status: problem ? 'error' : 'queued',
        progress: 0,
        error: problem,
      }
    })
    if (files.length > picked.length) {
      added.push({
        id: localId(),
        fileName: `${files.length - picked.length} more file${files.length - picked.length === 1 ? '' : 's'}`,
        status: 'error',
        progress: 0,
        error: `You can add up to ${UPLOAD_MAX_FILES_PER_BATCH} files at a time. Add the rest once these are done.`,
      })
    }
    // Finished rows from an earlier run are cleared so the list shows only this batch.
    setItems((list) => [
      ...list.filter(
        (i) => i.status === 'queued' || i.status === 'uploading' || i.status === 'saving',
      ),
      ...added,
    ])
    void pump()
  }

  /** Adds files to the queue (throttled so a double tap does not add them twice). */
  const start = useThrottle(
    (files: File[], clientId: number) => enqueue(files, clientId),
    TIMING.actionThrottleMs,
  )

  /** Cancels one file: aborts it if running (the partial object is deleted) or drops it from the queue. */
  const cancel = useCallback((id: string) => {
    if (runningRef.current?.id === id) {
      runningRef.current.xhr?.abort()
      return
    }
    queueRef.current = queueRef.current.filter((q) => q.id !== id)
    setItems((list) => list.filter((i) => i.id !== id))
  }, [])

  /** Hides finished and failed rows. */
  const clearFinished = useCallback(
    () => setItems((list) => list.filter((i) => i.status !== 'done' && i.status !== 'error')),
    [],
  )

  const busy = items.some(
    (i) => i.status === 'queued' || i.status === 'uploading' || i.status === 'saving',
  )
  return { items, start, cancel, clearFinished, busy }
}
