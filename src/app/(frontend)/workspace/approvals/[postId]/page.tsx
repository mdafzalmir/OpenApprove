import type { Metadata } from 'next'

import { PostRoute } from '@/components/manage/post/post-route'
import type { SearchParams } from '@/components/workspace/tab-scaffold'

export const metadata: Metadata = { title: 'Approval' }

/** A post waiting for approval, on its own page (staff). */
export default async function ApprovalPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ postId: string }>
  searchParams: SearchParams
}) {
  const [{ postId }, raw] = await Promise.all([params, searchParams])
  return <PostRoute origin="approvals" postId={postId} raw={raw} />
}
