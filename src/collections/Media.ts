import {
  APIError,
  type CollectionAfterChangeHook,
  type CollectionBeforeChangeHook,
  type CollectionConfig,
} from 'payload'

import { MEDIA_CATEGORIES } from '@/lib/constants/content'
import { MEDIA_MIME_TYPES } from '@/lib/constants/uploads'
import {
  clientIdOf,
  isStaff,
  loggedIn,
  relId,
  roleOf,
  staffOnly,
  staffOrOwnClient,
} from '@/payload/access'
import { logActivity } from '@/payload/hooks/activity'

/**
 * Client users may only create `client_asset` media for their own client (create + read only).
 * Uploader fields are always stamped from the session, never from input.
 */
const stampUpload: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create') return data

  if (!isStaff(req.user)) {
    const own = clientIdOf(req.user)
    if (own === null || relId(data.client) !== own) {
      throw new APIError('You can only upload files for your own account.', 403, undefined, true)
    }
    data.category = 'client_asset'
    const requestId = relId(data.assetRequest)
    if (requestId !== null) {
      const request = await req.payload.findByID({
        collection: 'asset-requests',
        id: requestId,
        depth: 0,
        overrideAccess: true,
        req,
      })
      if (relId(request.client) !== own) throw new APIError('Not found.', 404, undefined, true)
    }
  }

  data.uploadedBy = req.user ? relId(req.user.id) : null
  data.uploadedByRole = roleOf(req.user) ?? 'staff'
  return data
}

const logUpload: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  if (operation === 'create') {
    await logActivity(req, {
      client: doc.client,
      action: 'media.uploaded',
      entityType: 'media',
      entityId: doc.id,
      message: `${doc.uploadedByRole === 'client' ? 'Client' : 'Staff'} uploaded ${doc.filename ?? 'a file'}`,
    })
  }
  return doc
}

export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    useAsTitle: 'filename',
    defaultColumns: ['filename', 'client', 'category', 'uploadedByRole', 'createdAt'],
    group: 'Files',
  },
  access: {
    read: staffOrOwnClient,
    create: loggedIn,
    // Clients can never change or remove an uploaded file.
    update: staffOnly,
    delete: staffOnly,
  },
  upload: {
    mimeTypes: [...MEDIA_MIME_TYPES],
    // The workspace uploads straight to R2 first, then creates this record (design 7.4).
    filesRequiredOnCreate: false,
    crop: false,
    focalPoint: false,
    displayPreview: true,
  },
  hooks: {
    beforeChange: [stampUpload],
    afterChange: [logUpload],
  },
  fields: [
    { name: 'client', type: 'relationship', relationTo: 'clients', required: true, index: true },
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'client_asset',
      options: MEDIA_CATEGORIES.map((c) => ({
        label: c === 'client_asset' ? 'Client asset' : 'Approval creative',
        value: c,
      })),
    },
    {
      name: 'assetRequest',
      type: 'relationship',
      relationTo: 'asset-requests',
      index: true,
      admin: { description: 'Set when the file answers an asset request.' },
    },
    {
      name: 'uploadedBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'uploadedByRole',
      type: 'select',
      options: ['staff', 'client'],
      admin: { readOnly: true, position: 'sidebar' },
    },
  ],
}
