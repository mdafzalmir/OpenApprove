'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { TIMING } from '@/lib/constants/timing'
import { DOCUMENT_MIME_TYPES, MEDIA_MIME_TYPES, UPLOAD_MAX_BYTES, formatBytes, type UploadCollection } from '@/lib/constants/uploads'
import type { ActionResult } from '@/server/action-result'
import { abortUploadAction } from '@/server/controllers/files/files.actions'
import type { PresignedUploadDTO } from '@/server/dto'

import { useThrottle } from './use-throttle'

export type UploadStatus = 'idle' | 'uploading' | 'saving' | 'done' | 'error'

export interface UploadState {
  status: UploadStatus
  /** 0–100 while uploading. */
  progress: number
  fileName: string | null
  error: string | null
}

const ALLOWED: Record<UploadCollection, readonly string[]> = { media: MEDIA_MIME_TYPES, documents: DOCUMENT_MIME_TYPES }

/** Some browsers leave `type` empty for HEIC photos; fall back to the extension. */
function contentTypeOf(file: File): string {
  if (file.type) return file.type.toLowerCase()
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (ext === 'heic' || ext === 'heif') return `image/${ext}`
  return ''
}

const IDLE: UploadState = { status: 'idle', progress: 0, fileName: null, error: null }

/**
 * Direct browser → R2 upload with progress and cancel (steering 04):
 * presign (server checks auth, rate limit, type, size) → XHR PUT → `finalize` (server verifies
 * the object and creates the record). Cancelled or failed uploads are deleted right away.
 */
export function useUploader<T>(options: {
  target: UploadCollection
  /** Creates the record for an uploaded object key. */
  finalize: (key: string) => Promise<ActionResult<T>>
  onDone?: (data: T) => void
}) {
  const [state, setState] = useState<UploadState>(IDLE)
  const xhrRef = useRef<XMLHttpRequest | null>(null)
  const optionsRef = useRef(options)
  useEffect(() => {
    optionsRef.current = options
  }, [options])

  const fail = (fileName: string, error: string) => setState({ status: 'error', progress: 0, fileName, error })

  const run = async (file: File, clientId: number) => {
    const { target } = optionsRef.current
    const contentType = contentTypeOf(file)
    if (!ALLOWED[target].includes(contentType)) return fail(file.name, "This file type isn't supported here.")
    if (file.size > UPLOAD_MAX_BYTES) return fail(file.name, `Files can be up to ${formatBytes(UPLOAD_MAX_BYTES)}.`)
    if (file.size === 0) return fail(file.name, 'This file is empty.')

    setState({ status: 'uploading', progress: 0, fileName: file.name, error: null })

    let signed: PresignedUploadDTO
    try {
      const res = await fetch('/portal-api/uploads/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, clientId, fileName: file.name, size: file.size, contentType }),
      })
      const body = (await res.json()) as ActionResult<PresignedUploadDTO>
      if (!body.ok) return fail(file.name, body.error.message)
      signed = body.data
    } catch {
      return fail(file.name, "We couldn't start the upload. Check your connection and try again.")
    }

    const putOk = await new Promise<boolean | 'cancelled'>((resolve) => {
      const xhr = new XMLHttpRequest()
      xhrRef.current = xhr
      xhr.open('PUT', signed.url)
      for (const [name, value] of Object.entries(signed.headers)) xhr.setRequestHeader(name, value)
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) setState((s) => ({ ...s, progress: Math.round((e.loaded / e.total) * 100) }))
      }
      xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300)
      xhr.onerror = () => resolve(false)
      xhr.onabort = () => resolve('cancelled')
      xhr.send(file)
    })
    xhrRef.current = null

    if (putOk !== true) {
      void abortUploadAction(signed.key)
      if (putOk === 'cancelled') return setState(IDLE)
      return fail(file.name, 'The upload failed. Check your connection and try again.')
    }

    setState((s) => ({ ...s, status: 'saving', progress: 100 }))
    const result = await optionsRef.current.finalize(signed.key)
    if (!result.ok) {
      void abortUploadAction(signed.key)
      return fail(file.name, result.error.message)
    }
    setState({ status: 'done', progress: 100, fileName: file.name, error: null })
    optionsRef.current.onDone?.(result.data)
  }

  /** Starts an upload (throttled so a double tap does not upload twice). */
  const start = useThrottle((file: File, clientId: number) => {
    void run(file, clientId)
  }, TIMING.actionThrottleMs)

  /** Cancels the running upload; the partial object is deleted. */
  const cancel = useCallback(() => xhrRef.current?.abort(), [])
  const reset = useCallback(() => setState(IDLE), [])

  return { state, start, cancel, reset, busy: state.status === 'uploading' || state.status === 'saving' }
}
