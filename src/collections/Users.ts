import type {
  CollectionBeforeChangeHook,
  CollectionBeforeOperationHook,
  CollectionBeforeValidateHook,
  CollectionConfig,
} from 'payload'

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
    data.mustChangePassword = false
  }
  if (data.role === 'staff') data.client = null
  return data
}

/**
 * When staff set a password for a client login (here or in /admin), it is a temporary one:
 * the client is asked to choose their own the next time they open the portal.
 */
const flagTemporaryPassword: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const role = data.role ?? originalDoc?.role
  if (
    typeof data.password === 'string' &&
    data.password &&
    role === 'client' &&
    isStaff(req.user)
  ) {
    data.mustChangePassword = true
  }
  return data
}

/**
 * Client logins never get a "forgot password" email: their password only changes through
 * staff (reset) and the one-time "set your password" step in the portal. The REST response
 * stays the same, so it does not reveal which emails are client logins.
 */
const noResetEmailForClients: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation !== 'forgotPassword') return args
  const email = String((args as { data?: { email?: unknown } }).data?.email ?? '')
    .trim()
    .toLowerCase()
  if (!email) return args
  const { docs } = await req.payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    select: { role: true },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })
  return docs[0]?.role === 'client' ? { ...args, disableEmail: true } : args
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
    // Client users cannot change their record (or password) through /api or /admin. Their one
    // allowed change, replacing a temporary password, goes through AccountService.
    update: staffOnly,
    delete: staffOnly,
  },
  hooks: {
    beforeOperation: [noResetEmailForClients],
    beforeValidate: [firstUserIsStaff],
    beforeChange: [flagTemporaryPassword],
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
      options: ROLES.map((r) => ({
        label: r === 'staff' ? 'Staff (social media manager)' : 'Client',
        value: r,
      })),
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
        siblingData?.role === 'client' && !value
          ? 'Choose the client this login belongs to.'
          : true,
    },
    {
      name: 'mustChangePassword',
      type: 'checkbox',
      defaultValue: false,
      access: { create: staffField, update: staffField },
      // Managed by the app, never ticked by hand: on when staff set a client password, off once
      // the client sets their own (AccountService). Hidden from /admin forms.
      admin: { hidden: true },
    },
  ],
}
