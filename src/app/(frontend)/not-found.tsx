import { Compass } from 'lucide-react'
import Link from 'next/link'

import { EmptyState } from '@/components/common/empty-state'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-svh max-w-lg items-center px-5">
      <EmptyState
        icon={Compass}
        title="This page doesn't exist"
        description="The link may be old or mistyped."
        className="w-full"
        action={
          <Link href="/" className="font-medium text-teal underline-offset-4 hover:underline">
            Go to my workspace
          </Link>
        }
      />
    </main>
  )
}
