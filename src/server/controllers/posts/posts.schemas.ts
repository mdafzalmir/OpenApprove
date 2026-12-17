import { z } from 'zod'

import { CONTENT_TYPES, PLATFORMS, POST_STATUSES } from '@/lib/constants/content'
import { isHttpUrl } from '@/lib/embeds/embed'

import { zId, zOptionalText, zPickedId, zText, zYmd } from '../shared/fields'

const postFields = {
  clientId: zPickedId('Choose a client.'),
  title: zText(160, 'Title'),
  date: zYmd,
  type: z.enum(CONTENT_TYPES),
  platforms: z.array(z.enum(PLATFORMS)).min(1, 'Pick at least one platform.'),
  status: z.enum(POST_STATUSES),
  caption: zOptionalText(2200),
  instructions: zOptionalText(1000),
}

export const postSchema = z.object(postFields)
export const updatePostSchema = z.object({ id: zId, ...postFields })
export const postStatusSchema = z.object({ id: zId, status: z.enum(POST_STATUSES) })
export const removePostMediaSchema = z.object({ postId: zId, mediaId: zId })
export const commentSchema = z.object({
  postId: zPickedId('Choose a post.'),
  body: zText(2000, 'Comment'),
})

export const addLinkSchema = z.object({
  postId: zId,
  url: z
    .string()
    .trim()
    .min(1, 'Paste a link.')
    .max(2000, 'This link is too long.')
    .refine(isHttpUrl, 'Use a full link starting with https://'),
  label: zOptionalText(120),
})

export const removeLinkSchema = z.object({ postId: zId, linkId: z.string().trim().min(1).max(64) })
