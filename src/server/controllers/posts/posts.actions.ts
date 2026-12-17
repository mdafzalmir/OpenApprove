'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'

import type { PostStatus } from '@/lib/constants/content'
import type { ActionResult } from '@/server/action-result'
import type { PostDTO } from '@/server/dto'

import { enforceRateLimit } from '../shared/rate-limit'
import { formObject, zId } from '../shared/fields'
import { staffMutation } from '../shared/staff'
import {
  addLinkSchema,
  commentSchema,
  postSchema,
  postStatusSchema,
  removeLinkSchema,
  removePostMediaSchema,
  updatePostSchema,
} from './posts.schemas'

const ARRAYS = ['platforms'] as const

/** Returns the new post so the dialog can switch straight to adding creatives. */
export async function createPostAction(formData: FormData): Promise<ActionResult<PostDTO>> {
  return staffMutation((c) => c.posts.create(postSchema.parse(formObject(formData, ARRAYS))))
}

export async function updatePostAction(formData: FormData): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    const { id, ...input } = updatePostSchema.parse(formObject(formData, ARRAYS))
    await c.posts.update(id, input)
    return null
  })
}

/** One-click status change (Mark Scheduled / Published...). */
export async function setPostStatusAction(
  id: number,
  status: PostStatus,
): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    const input = postStatusSchema.parse({ id, status })
    await c.posts.setStatus(input.id, input.status)
    return null
  })
}

/** Only in-app workspace paths may be used as a redirect target. */
const returnToSchema = z
  .string()
  .max(500)
  .regex(/^\/workspace\/[A-Za-z0-9/_?=&%.-]*$/)
  .refine((v) => !v.includes('//'))
  .optional()

/**
 * Deletes the post, its comments and its creatives. From the post page, pass `returnTo`
 * (a /workspace path) to go back to the list instead of re-rendering a deleted post.
 */
export async function deletePostAction(id: number, returnTo?: string): Promise<ActionResult<null>> {
  const target = returnToSchema.safeParse(returnTo)
  const result = await staffMutation(async (c) => {
    await c.posts.remove(zId.parse(id))
    return null
  })
  if (result.ok && target.success && target.data) redirect(target.data)
  return result
}

/** Removes one creative from a post; the file is deleted from storage. */
export async function removePostMediaAction(
  postId: number,
  mediaId: number,
): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    const input = removePostMediaSchema.parse({ postId, mediaId })
    await c.posts.removeMedia(input.postId, input.mediaId)
    return null
  })
}

/** Staff comment on a post (rate limited like all feedback). */
export async function addCommentAction(formData: FormData): Promise<ActionResult<null>> {
  return staffMutation(async (c, actor) => {
    const input = commentSchema.parse(formObject(formData))
    await enforceRateLimit('feedback', String(actor.userId))
    await c.posts.addComment(input.postId, input.body)
    return null
  })
}

export async function deleteCommentAction(id: number): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    await c.posts.removeComment(zId.parse(id))
    return null
  })
}

/** Adds a creative link (Drive, YouTube unlisted, Instagram, any https link). */
export async function addPostLinkAction(formData: FormData): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    const input = addLinkSchema.parse(formObject(formData))
    await c.posts.addLink(input.postId, input.url, input.label)
    return null
  })
}

export async function removePostLinkAction(
  postId: number,
  linkId: string,
): Promise<ActionResult<null>> {
  return staffMutation(async (c) => {
    const input = removeLinkSchema.parse({ postId, linkId })
    await c.posts.removeLink(input.postId, input.linkId)
    return null
  })
}
