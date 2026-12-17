import type { Metadata } from 'next'

import { PostRoute } from '@/components/manage/post/post-route'
import type { SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Post' }

/** A calendar item on its own page (staff). */
export default async function CalendarPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ postId: string }>
  searchParams: SearchParams
}) {
  const [{ postId }, raw] = await Promise.all([params, searchParams])
  return <PostRoute origin="calendar" postId={postId} raw={raw} />
}
