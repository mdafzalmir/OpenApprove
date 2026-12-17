import type {
  CollectionAfterChangeHook,
  CollectionBeforeChangeHook,
  CollectionConfig,
} from 'payload'

import { TASK_OWNERS, TASK_STATUSES } from '@/lib/constants/content'
import { defaultDateYmd, ymdToIso } from '@/lib/dates'
import { staffOnly, staffOrOwnClient } from '@/payload/access'
import { logActivity } from '@/payload/hooks/activity'

const stampCompletion: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  if (data.status === 'Done' && originalDoc?.status !== 'Done')
    data.completedAt = new Date().toISOString()
  if (data.status === 'To do') data.completedAt = null
  return data
}

const logCompletion: CollectionAfterChangeHook = async ({ doc, previousDoc, req }) => {
  if (doc.status === 'Done' && previousDoc?.status !== 'Done') {
    await logActivity(req, {
      client: doc.client,
      action: 'task.completed',
      entityType: 'tasks',
      entityId: doc.id,
      message: `Task "${doc.title}" was completed`,
    })
  }
  return doc
}

export const Tasks: CollectionConfig = {
  slug: 'tasks',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'client', 'owner', 'dueDate', 'status'],
    group: 'Content',
  },
  defaultSort: 'dueDate',
  access: {
    read: staffOrOwnClient,
    create: staffOnly,
    // Client users toggle their own tasks through TaskService, not the REST API.
    update: staffOnly,
    delete: staffOnly,
  },
  hooks: {
    beforeChange: [stampCompletion],
    afterChange: [logCompletion],
  },
  fields: [
    { name: 'client', type: 'relationship', relationTo: 'clients', required: true, index: true },
    { name: 'title', type: 'text', required: true, maxLength: 160 },
    {
      type: 'row',
      fields: [
        {
          name: 'dueDate',
          type: 'date',
          required: true,
          defaultValue: () => ymdToIso(defaultDateYmd()),
          admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' } },
        },
        {
          name: 'owner',
          type: 'select',
          required: true,
          defaultValue: 'agency',
          options: TASK_OWNERS.map((o) => ({
            label: o === 'agency' ? 'Agency' : 'Client',
            value: o,
          })),
        },
      ],
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'To do',
      options: TASK_STATUSES.map((s) => ({ label: s, value: s })),
      admin: { position: 'sidebar' },
    },
    { name: 'completedAt', type: 'date', admin: { readOnly: true, position: 'sidebar' } },
  ],
}
