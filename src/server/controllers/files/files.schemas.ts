import { z } from 'zod'

import { MEDIA_CATEGORIES } from '@/lib/constants/content'
import { UPLOAD_MAX_BYTES, UPLOAD_PREFIXES, type UploadCollection } from '@/lib/constants/uploads'

import { zId, zOptionalId, zText } from '../shared/fields'

const targets = Object.keys(UPLOAD_PREFIXES) as [UploadCollection, ...UploadCollection[]]

/** Body of POST /portal-api/uploads/presign. Type and size are checked again by the service and after upload. */
export const presignSchema = z.object({
  target: z.enum(targets),
  clientId: zId,
  fileName: z.string().trim().min(1).max(255),
  size: z.number().int().positive().max(UPLOAD_MAX_BYTES),
  contentType: z.string().trim().toLowerCase().min(3).max(127),
})

const objectKey = z.string().trim().min(10).max(300)

export const finalizeMediaSchema = z.object({
  key: objectKey,
  clientId: zId,
  category: z.enum(MEDIA_CATEGORIES),
  assetRequestId: zOptionalId,
  postId: zOptionalId,
})

export const finalizeDocumentSchema = z.object({
  key: objectKey,
  clientId: zId,
  title: zText(160, 'Title'),
})

export const abortSchema = z.object({ key: objectKey })

export const renameDocumentSchema = z.object({ id: zId, title: zText(160, 'Title') })
