import type { CollectionAfterChangeHook, CollectionConfig } from 'payload'

import { ASSET_REQUEST_STATUSES } from '@/lib/constants/content'
import { ASSET_REQUEST_ALLOW_MULTIPLE_DEFAULT } from '@/lib/constants/manage'
import { defaultDateYmd, ymdToIso } from '@/lib/dates'
import { staffOnly, staffOrOwnClient } from '@/payload/access'
import { logActivity } from '@/payload/hooks/activity'

const logRequest: CollectionAfterChangeHook = async ({ doc, previousDoc, operation, req }) => {
  if (operation === 'create') {
    await logActivity(req, {
      client: doc.client,
      action: 'asset_request.created',
      entityType: 'asset-requests',
      entityId: doc.id,
      message: `Asset request "${doc.title}" was created`,
    })
  } else if (doc.status === 'Fulfilled' && previousDoc?.status !== 'Fulfilled') {
    await logActivity(req, {
      client: doc.client,
      action: 'asset_request.fulfilled',
      entityType: 'asset-requests',
      entityId: doc.id,
      message: `Asset request "${doc.title}" was marked done`,
    })
  }
  return doc
}

export const AssetRequests: CollectionConfig = {
  slug: 'asset-requests',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'client', 'dueDate', 'status'],
    group: 'Content',
  },
  defaultSort: 'dueDate',
  access: {
    read: staffOrOwnClient,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  hooks: {
    afterChange: [logRequest],
  },
  fields: [
    { name: 'client', type: 'relationship', relationTo: 'clients', required: true, index: true },
    { name: 'title', type: 'text', required: true, maxLength: 160 },
    {
      name: 'dueDate',
      type: 'date',
      required: true,
      defaultValue: () => ymdToIso(defaultDateYmd()),
      admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' } },
    },
    { name: 'instructions', type: 'textarea', maxLength: 2000 },
    {
      name: 'allowMultiple',
      type: 'checkbox',
      label: 'Client can upload several files',
      defaultValue: ASSET_REQUEST_ALLOW_MULTIPLE_DEFAULT,
      admin: { description: 'Untick when you need exactly one file, such as a logo.' },
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      index: true,
      defaultValue: 'Open',
      options: ASSET_REQUEST_STATUSES.map((s) => ({ label: s, value: s })),
      admin: { position: 'sidebar' },
    },
    {
      // Reverse relation: clients attach files by creating media that points here,
      // so they never need update access on the request (decision: create-only uploads).
      name: 'uploads',
      type: 'join',
      collection: 'media',
      on: 'assetRequest',
      defaultLimit: 50,
    },
  ],
}
