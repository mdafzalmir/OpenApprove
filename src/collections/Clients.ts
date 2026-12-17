import type { CollectionAfterChangeHook, CollectionConfig } from 'payload'

import { CLIENT_STATUSES } from '@/lib/constants/content'
import { todayYmd, ymdToIso } from '@/lib/dates'
import { nobodyField, staffField, staffOnly, staffOrOwnClientRecord } from '@/payload/access'
import { logActivity } from '@/payload/hooks/activity'
import { finishMetaTokenOnCreate, protectMetaToken } from '@/payload/hooks/meta-token'

const logClientCreated: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  if (operation === 'create') {
    await logActivity(req, {
      client: doc.id,
      action: 'client.created',
      entityType: 'clients',
      entityId: doc.id,
      message: `Client ${doc.name} was added`,
    })
  }
  return doc
}

export const Clients: CollectionConfig = {
  slug: 'clients',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'business', 'package', 'status', 'startDate'],
    listSearchableFields: ['name', 'business', 'email'],
    group: 'Clients',
  },
  access: {
    read: staffOrOwnClientRecord,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  hooks: {
    beforeChange: [protectMetaToken],
    afterChange: [finishMetaTokenOnCreate, logClientCreated],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, maxLength: 120 },
        { name: 'business', type: 'text', maxLength: 160 },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'email', type: 'email' },
        { name: 'phone', type: 'text', maxLength: 40 },
      ],
    },
    {
      name: 'package',
      type: 'relationship',
      relationTo: 'packages',
      required: true,
      index: true,
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'Onboarding',
      options: CLIENT_STATUSES.map((s) => ({ label: s, value: s })),
      admin: { position: 'sidebar' },
    },
    {
      name: 'startDate',
      type: 'date',
      required: true,
      defaultValue: () => ymdToIso(todayYmd()),
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' },
      },
    },
    {
      name: 'notes',
      type: 'textarea',
      maxLength: 4000,
      access: { read: staffField },
      admin: { description: 'Only visible to staff.' },
    },
    {
      type: 'collapsible',
      label: 'Meta (Facebook & Instagram)',
      admin: {
        initCollapsed: true,
        description:
          'Optional. With a token saved, "Sync Meta now" fills monthly metrics automatically.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'metaPageId',
              label: 'Facebook Page ID',
              type: 'text',
              maxLength: 64,
              access: { read: staffField },
            },
            {
              name: 'metaIgUserId',
              label: 'Instagram User ID',
              type: 'text',
              maxLength: 64,
              access: { read: staffField },
            },
          ],
        },
        {
          name: 'metaAccessToken',
          label: 'Page access token',
          type: 'text',
          maxLength: 1024,
          // Always empty in the database (the hook clears it), so staff only ever see a blank box.
          access: { read: staffField },
          admin: {
            description:
              'Paste a new token to replace the saved one. It is encrypted and never shown again.',
            autoComplete: 'off',
          },
        },
        {
          name: 'metaTokenHint',
          label: 'Saved token',
          type: 'text',
          access: { read: staffField },
          admin: { readOnly: true, description: 'Last characters of the saved token.' },
        },
        {
          name: 'removeMetaToken',
          label: 'Remove saved token',
          type: 'checkbox',
          defaultValue: false,
          access: { read: staffField },
        },
        {
          name: 'metaAccessTokenEncrypted',
          type: 'text',
          // Readable only through the Local API with overrideAccess (ClientRepository).
          access: { read: nobodyField },
          admin: { hidden: true },
        },
      ],
    },
  ],
}
