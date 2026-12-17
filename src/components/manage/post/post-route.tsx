import 'server-only'

import { redirect } from 'next/navigation'

import { getPostPage } from '@/server/controllers/posts/posts.queries'
import type { RawSearchParams } from '@/server/controllers/shared/staff'
import { postBackHref, postHref, type PostOrigin } from '@/lib/workspace/post-href'

import { PostPage } from './post-page'

/**
 * Server side of a post page nested under Calendar or Approvals. Keeps `?client=` in step with
 * the post: missing → added; switched to another client in the top bar → back to that client's list.
 */
export async function PostRoute({
  origin,
  postId,
  raw,
}: {
  origin: PostOrigin
  postId: string
  raw: RawSearchParams
}) {
  const data = await getPostPage(postId, `/workspace/${origin}/${postId}`)
  const requested = typeof raw.client === 'string' ? raw.client : undefined
  const view = raw.view === 'day' ? 'day' : 'month'
  if (requested === undefined)
    redirect(postHref(origin, data.post, origin === 'calendar' ? view : undefined))
  if (requested !== String(data.post.clientId))
    redirect(`/workspace/${origin}?client=${encodeURIComponent(requested)}`)
  return <PostPage data={data} origin={origin} backHref={postBackHref(origin, data.post, view)} />
}
