'use server'

import { runAction, type ActionResult } from '@/server/action-result'
import type { DocumentDTO, MediaDTO } from '@/server/dto'
import { createContainer } from '@/server/modules/container'
import { requireSession } from '@/server/modules/context'

import { formObject, zId } from '../shared/fields'
import { staffMutation } from '../shared/staff'
import {
  abortSchema,
  finalizeDocumentSchema,
  finalizeMediaSchema,
  renameDocumentSchema,
} from './files.schemas'

/** Step 3 of a direct upload: verify the object in R2 and create the media record. */
export async function finalizeMediaAction(input: {
  key: string
  clientId: number
  category: string
  assetRequestId?: number | null
  postId?: number | null
}): Promise<ActionResult<MediaDTO>> {
  return staffMutation((c) => c.assets.finalizeMedia(finalizeMediaSchema.parse(input)))
}

/** Step 3 of a direct upload: verify the object in R2 and create the document record. */
export async function finalizeDocumentAction(input: {
  key: string
  clientId: number
  title: string
}): Promise<ActionResult<DocumentDTO>> {
  return staffMutation((c) => c.assets.finalizeDocument(finalizeDocumentSchema.parse(input)))
}

/** Deletes the object of a cancelled or failed upload right away (any signed-in user, own tenant only). */
export async function abortUploadAction(key: string): Promise<ActionResult<null>> {
  return runAction(async () => {
    const ctx = await requireSession()
    await createContainer(ctx).assets.abort(abortSchema.parse({ key }).key)
    return null
  })
}

/** Deletes the record and the file in storage. */
export async function deleteMediaAction(id: number): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    await c.assets.removeMedia(zId.parse(id))
    return null
  })
}

export async function renameDocumentAction(formData: FormData): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    const { id, title } = renameDocumentSchema.parse(formObject(formData))
    await c.assets.renameDocument(id, title)
    return null
  })
}

/** Deletes the record and the file in storage. */
export async function deleteDocumentAction(id: number): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    await c.assets.removeDocument(zId.parse(id))
    return null
  })
}
