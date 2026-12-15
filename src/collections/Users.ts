import type { CollectionBeforeValidateHook, CollectionConfig } from 'payload'

import { SESSION_MAX_AGE_SECONDS } from '@/lib/constants/app'
import { ROLES } from '@/lib/constants/content'
import { isStaff, staffField, staffOnly, staffOrSelf } from '@/payload/access'

/** The very first account (created at /admin/create-first-user) is always staff. */
const firstUserIsStaff: CollectionBeforeValidateHook = async ({ data, operation, req }) => {
  if (operation !== 'create' || !data) return data
  const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true, req })
  if (totalDocs === 0) {
    data.role = 'staff'
    data.client = null
  }
  if (data.role === 'staff') data.client = null
  return data
}

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['name', 'email', 'role', 'client'],
    group: 'Access',
    description: 'Staff logins and one login per client.',
  },
  auth: {
    tokenExpiration: SESSION_MAX_AGE_SECONDS,
    maxLoginAttempts: 10,
    lockTime: 10 * 60 * 1000,
    cookies: {
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    },
  },
  access: {
    admin: ({ req }) => isStaff(req.user),
    read: staffOrSelf,
    create: staffOnly,
    update: staffOrSelf,
    delete: staffOnly,
  },
  hooks: {
    beforeValidate: [firstUserIsStaff],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      maxLength: 120,
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'client',
      options: ROLES.map((r) => ({ label: r === 'staff' ? 'Staff (social media manager)' : 'Client', value: r })),
      saveToJWT: true,
      access: { create: staffField, update: staffField },
      admin: { position: 'sidebar' },
    },
    {
      name: 'client',
      type: 'relationship',
      relationTo: 'clients',
      // One login per client (decision 18).
      unique: true,
      index: true,
      saveToJWT: true,
      access: { create: staffField, update: staffField },
      admin: {
        position: 'sidebar',
        condition: (data) => data?.role === 'client',
        description: 'The client this login belongs to.',
      },
      validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) =>
        siblingData?.role === 'client' && !value ? 'Choose the client this login belongs to.' : true,
    },
  ],
}
