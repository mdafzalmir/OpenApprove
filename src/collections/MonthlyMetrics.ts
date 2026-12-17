import type { CollectionAfterChangeHook, CollectionConfig } from 'payload'

import { METRIC_SOURCES } from '@/lib/constants/content'
import { formatMonth } from '@/lib/dates'
import { staffOnly, staffOrOwnClient } from '@/payload/access'
import { logActivity } from '@/payload/hooks/activity'

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/

const logMetrics: CollectionAfterChangeHook = async ({ doc, req }) => {
  await logActivity(req, {
    client: doc.client,
    action: 'metrics.updated',
    entityType: 'monthly-metrics',
    entityId: doc.id,
    message: `Performance for ${formatMonth(doc.month)} was updated (${doc.source})`,
  })
  return doc
}

const metric = (name: string, label: string) => ({
  name,
  label,
  type: 'number' as const,
  min: 0,
  defaultValue: 0,
})

/** One row per client per month. Entered manually or filled by "Sync Meta now". */
export const MonthlyMetrics: CollectionConfig = {
  slug: 'monthly-metrics',
  labels: { singular: 'Monthly metrics', plural: 'Monthly metrics' },
  admin: {
    useAsTitle: 'month',
    defaultColumns: ['month', 'client', 'reach', 'views', 'engagement', 'source'],
    group: 'Clients',
  },
  defaultSort: '-month',
  indexes: [{ fields: ['client', 'month'], unique: true }],
  access: {
    read: staffOrOwnClient,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  hooks: {
    afterChange: [logMetrics],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'client',
          type: 'relationship',
          relationTo: 'clients',
          required: true,
          index: true,
        },
        {
          name: 'month',
          type: 'text',
          required: true,
          index: true,
          admin: { description: 'Format YYYY-MM, e.g. 2026-12' },
          validate: (value: unknown) =>
            typeof value === 'string' && MONTH_RE.test(value)
              ? true
              : 'Use the format YYYY-MM, e.g. 2026-12.',
        },
      ],
    },
    {
      type: 'row',
      fields: [
        metric('reach', 'Reach'),
        metric('views', 'Views'),
        metric('engagement', 'Engagement'),
        metric('publishedCount', 'Published'),
        metric('profileVisits', 'Profile visits'),
      ],
    },
    {
      name: 'source',
      type: 'select',
      required: true,
      defaultValue: 'manual',
      options: METRIC_SOURCES.map((s) => ({
        label: s === 'meta' ? 'Meta sync' : s === 'demo' ? 'Demo data' : 'Manual',
        value: s,
      })),
      admin: { position: 'sidebar' },
    },
    { name: 'syncedAt', type: 'date', admin: { readOnly: true, position: 'sidebar' } },
  ],
}
