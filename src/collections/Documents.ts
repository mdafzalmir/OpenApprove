import type {
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionConfig,
} from 'payload'

import { DOCUMENT_CATEGORY } from '@/lib/constants/content'
import { DOCUMENT_MIME_TYPES } from '@/lib/constants/uploads'
import { relId, staffOnly, staffOrOwnClient } from '@/payload/access'
import { logActivity } from '@/payload/hooks/activity'

const stampDocument: CollectionBeforeChangeHook = ({ data, operation, req }) => {
  data.category = DOCUMENT_CATEGORY
  if (operation === 'create') data.uploadedBy = req.user ? relId(req.user.id) : null
  return data
}

const logDocument: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  if (operation === 'create') {
    await logActivity(req, {
      client: doc.client,
      action: 'document.uploaded',
      entityType: 'documents',
      entityId: doc.id,
      message: `Document "${doc.title}" was shared`,
    })
  }
  return doc
}

export const Documents: CollectionConfig = {
  slug: 'documents',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'client', 'filename', 'createdAt'],
    group: 'Files',
    description:
      'Contracts, reports and strategy files shared with a client. Clients can only download.',
  },
  access: {
    read: staffOrOwnClient,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  upload: {
    mimeTypes: [...DOCUMENT_MIME_TYPES],
    filesRequiredOnCreate: false,
    crop: false,
    focalPoint: false,
  },
  hooks: {
    beforeChange: [stampDocument],
    afterChange: [logDocument],
  },
  fields: [
    { name: 'client', type: 'relationship', relationTo: 'clients', required: true, index: true },
    { name: 'title', type: 'text', required: true, maxLength: 160 },
    {
      name: 'category',
      type: 'select',
      defaultValue: DOCUMENT_CATEGORY,
      options: [{ label: 'Agency document', value: DOCUMENT_CATEGORY }],
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'uploadedBy',
      type: 'relationship',
      relationTo: 'users',
      admin: { readOnly: true, position: 'sidebar' },
    },
  ],
}
