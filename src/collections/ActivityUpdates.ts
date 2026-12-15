import type { CollectionConfig } from 'payload'

import { nobody, staffOnly, staffOrOwnClient } from '@/payload/access'
import { ACTIVITY_ACTIONS } from '@/payload/hooks/activity'

/** Audit trail. Written only by collection hooks (`logActivity`), never through the API. */
export const ActivityUpdates: CollectionConfig = {
  slug: 'activity-updates',
  admin: {
    useAsTitle: 'message',
    defaultColumns: ['message', 'client', 'actorRole', 'createdAt'],
    group: 'System',
  },
  defaultSort: '-createdAt',
  disableDuplicate: true,
  access: {
    read: staffOrOwnClient,
    create: nobody,
    update: nobody,
    delete: staffOnly,
  },
  fields: [
    { name: 'client', type: 'relationship', relationTo: 'clients', required: true, index: true },
    { name: 'actor', type: 'relationship', relationTo: 'users' },
    { name: 'actorRole', type: 'select', options: ['staff', 'client', 'system'] },
    { name: 'action', type: 'select', required: true, index: true, options: [...ACTIVITY_ACTIONS] },
    { name: 'entityType', type: 'text', maxLength: 40 },
    { name: 'entityId', type: 'text', maxLength: 40 },
    { name: 'message', type: 'text', required: true, maxLength: 280 },
  ],
}
