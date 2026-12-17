import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionConfig,
  PayloadRequest,
} from 'payload'

import { DEFAULT_CLIENT_INSTRUCTIONS } from '@/lib/constants/app'
import {
  CONTENT_TYPES,
  DEFAULT_PLATFORMS,
  PLATFORMS,
  PLATFORM_LABELS,
  POST_STATUSES,
} from '@/lib/constants/content'
import { MAX_CREATIVE_LINKS } from '@/lib/constants/manage'
import { defaultDateYmd, ymdToIso } from '@/lib/dates'
import { isHttpUrl } from '@/lib/embeds/embed'
import { relId, staffOnly, staffOrOwnClient } from '@/payload/access'
import { logActivity } from '@/payload/hooks/activity'

function mediaIds(value: unknown): number[] {
  if (!Array.isArray(value)) return []
  return value.map(relId).filter((id): id is number => id !== null)
}

/**
 * Deletes approval creatives no longer attached to the post (no revision history, decision 25).
 * Deleting the media doc makes the storage plugin delete the R2 object.
 */
async function deleteCreatives(req: PayloadRequest, ids: number[]): Promise<void> {
  if (ids.length === 0) return
  await req.payload.delete({
    collection: 'media',
    where: { and: [{ id: { in: ids } }, { category: { equals: 'approval_creative' } }] },
    req,
    overrideAccess: true,
  })
}

const afterPostChange: CollectionAfterChangeHook = async ({ doc, previousDoc, operation, req }) => {
  if (operation === 'create') {
    await logActivity(req, {
      client: doc.client,
      action: 'post.created',
      entityType: 'posts',
      entityId: doc.id,
      message: `${doc.type} "${doc.title}" was added for ${String(doc.date).slice(0, 10)}`,
    })
    return doc
  }

  if (previousDoc?.status !== doc.status) {
    await logActivity(req, {
      client: doc.client,
      action: 'post.status_changed',
      entityType: 'posts',
      entityId: doc.id,
      message: `"${doc.title}" moved from ${previousDoc?.status ?? 'none'} to ${doc.status}`,
    })
  }

  const kept = new Set(mediaIds(doc.media))
  await deleteCreatives(
    req,
    mediaIds(previousDoc?.media).filter((id) => !kept.has(id)),
  )
  return doc
}

const afterPostDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  await deleteCreatives(req, mediaIds(doc.media))
  return doc
}

export const Posts: CollectionConfig = {
  slug: 'posts',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'client', 'date', 'type', 'status'],
    listSearchableFields: ['title', 'caption'],
    group: 'Content',
  },
  defaultSort: 'date',
  access: {
    read: staffOrOwnClient,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  hooks: {
    afterChange: [afterPostChange],
    afterDelete: [afterPostDelete],
  },
  fields: [
    { name: 'client', type: 'relationship', relationTo: 'clients', required: true, index: true },
    { name: 'title', type: 'text', required: true, maxLength: 160 },
    {
      type: 'row',
      fields: [
        {
          name: 'date',
          type: 'date',
          required: true,
          index: true,
          defaultValue: () => ymdToIso(defaultDateYmd()),
          admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' } },
        },
        {
          name: 'type',
          type: 'select',
          required: true,
          defaultValue: 'Reel',
          options: CONTENT_TYPES.map((t) => ({ label: t, value: t })),
        },
      ],
    },
    {
      name: 'platforms',
      type: 'select',
      hasMany: true,
      required: true,
      defaultValue: [...DEFAULT_PLATFORMS],
      options: PLATFORMS.map((p) => ({ label: PLATFORM_LABELS[p], value: p })),
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      index: true,
      defaultValue: 'Draft',
      options: POST_STATUSES.map((s) => ({ label: s, value: s })),
      admin: { position: 'sidebar' },
    },
    { name: 'caption', type: 'textarea', maxLength: 2200 },
    {
      name: 'instructions',
      label: 'Instructions for the client',
      type: 'textarea',
      maxLength: 1000,
      defaultValue: DEFAULT_CLIENT_INSTRUCTIONS,
    },
    {
      name: 'media',
      label: 'Creatives',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      maxRows: 20,
      admin: { description: 'Removed creatives are deleted from storage.' },
    },
    {
      // Creatives hosted elsewhere (Drive, YouTube unlisted, Instagram, Vimeo...): for files
      // over the upload limit, or already published content. Shown embedded when possible.
      name: 'creativeLinks',
      label: 'Creative links',
      type: 'array',
      maxRows: MAX_CREATIVE_LINKS,
      fields: [
        {
          name: 'url',
          type: 'text',
          required: true,
          maxLength: 2000,
          validate: (value: unknown) =>
            typeof value === 'string' && isHttpUrl(value)
              ? true
              : 'Use a full link starting with https://',
        },
        { name: 'label', type: 'text', maxLength: 120 },
      ],
    },
  ],
}
