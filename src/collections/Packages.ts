import {
  APIError,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionConfig,
} from 'payload'

import {
  CONTENT_TYPES,
  DELIVERABLE_KEYS,
  MAX_DELIVERABLE_COUNT,
  PACKAGE_LIMITS,
} from '@/lib/constants/content'
import { loggedIn, staffOnly } from '@/payload/access'

const enforceMaxPackages: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create') return data
  const { totalDocs } = await req.payload.count({
    collection: 'packages',
    overrideAccess: true,
    req,
  })
  if (totalDocs >= PACKAGE_LIMITS.max) {
    throw new APIError(
      `You can have at most ${PACKAGE_LIMITS.max} packages. Edit an existing one instead.`,
      400,
      undefined,
      true,
    )
  }
  return data
}

const protectPackageDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const [{ totalDocs: packages }, { totalDocs: inUse }] = await Promise.all([
    req.payload.count({ collection: 'packages', overrideAccess: true, req }),
    req.payload.count({
      collection: 'clients',
      where: { package: { equals: id } },
      overrideAccess: true,
      req,
    }),
  ])
  if (packages <= PACKAGE_LIMITS.min) {
    throw new APIError('At least one package must exist.', 400, undefined, true)
  }
  if (inUse > 0) {
    throw new APIError(
      `This package is used by ${inUse} client(s). Move them to another package first.`,
      400,
      undefined,
      true,
    )
  }
}

export const Packages: CollectionConfig = {
  slug: 'packages',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'sortOrder', 'updatedAt'],
    group: 'Clients',
    description: `Between ${PACKAGE_LIMITS.min} and ${PACKAGE_LIMITS.max} packages. Counts are per 30-day cycle.`,
  },
  defaultSort: 'sortOrder',
  access: {
    read: loggedIn,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  hooks: {
    beforeChange: [enforceMaxPackages],
    beforeDelete: [protectPackageDelete],
  },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true, maxLength: 60 },
    { name: 'description', type: 'textarea', maxLength: 400 },
    { name: 'sortOrder', type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    {
      name: 'deliverables',
      type: 'group',
      admin: { description: 'How many of each content type are delivered per 30-day cycle.' },
      fields: [
        {
          type: 'row',
          fields: CONTENT_TYPES.map((type) => ({
            name: DELIVERABLE_KEYS[type],
            label: `${type}s`,
            type: 'number' as const,
            required: true,
            defaultValue: 0,
            min: 0,
            max: MAX_DELIVERABLE_COUNT,
          })),
        },
      ],
    },
    {
      name: 'services',
      type: 'array',
      labels: { singular: 'Service', plural: 'Services' },
      maxRows: 20,
      fields: [{ name: 'label', type: 'text', required: true, maxLength: 120 }],
    },
  ],
}
