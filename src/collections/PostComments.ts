import {
  APIError,
  type CollectionAfterChangeHook,
  type CollectionBeforeChangeHook,
  type CollectionConfig,
} from 'payload'

import {
  clientIdOf,
  isStaff,
  loggedIn,
  nobody,
  relId,
  roleOf,
  staffOnly,
  staffOrOwnClient,
} from '@/payload/access'
import { logActivity } from '@/payload/hooks/activity'

/** Copies the tenant from the post and stamps the author. Client users may only comment on their own posts. */
const stampComment: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create') return data
  const postId = relId(data.post)
  if (postId === null) throw new APIError('A comment needs a post.', 400, undefined, true)

  const post = await req.payload.findByID({
    collection: 'posts',
    id: postId,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const postClient = relId(post.client)
  if (!isStaff(req.user) && clientIdOf(req.user) !== postClient) {
    throw new APIError('Not found.', 404, undefined, true)
  }

  data.client = postClient
  data.author = req.user ? relId(req.user.id) : null
  data.authorRole = roleOf(req.user) ?? 'staff'
  return data
}

const logComment: CollectionAfterChangeHook = async ({ doc, operation, req }) => {
  if (operation === 'create') {
    await logActivity(req, {
      client: doc.client,
      action: 'comment.added',
      entityType: 'posts',
      entityId: relId(doc.post) ?? '',
      message: `${doc.authorRole === 'client' ? 'Client' : 'Staff'} commented: ${String(doc.body).slice(0, 120)}`,
    })
  }
  return doc
}

export const PostComments: CollectionConfig = {
  slug: 'post-comments',
  admin: {
    useAsTitle: 'body',
    defaultColumns: ['body', 'post', 'authorRole', 'createdAt'],
    group: 'Content',
  },
  defaultSort: 'createdAt',
  access: {
    read: staffOrOwnClient,
    create: loggedIn,
    update: nobody,
    delete: staffOnly,
  },
  hooks: {
    beforeChange: [stampComment],
    afterChange: [logComment],
  },
  fields: [
    { name: 'post', type: 'relationship', relationTo: 'posts', required: true, index: true },
    { name: 'body', type: 'textarea', required: true, maxLength: 2000 },
    {
      name: 'client',
      type: 'relationship',
      relationTo: 'clients',
      index: true,
      admin: { readOnly: true },
    },
    { name: 'author', type: 'relationship', relationTo: 'users', admin: { readOnly: true } },
    {
      name: 'authorRole',
      type: 'select',
      options: ['staff', 'client'],
      admin: { readOnly: true },
    },
  ],
}
