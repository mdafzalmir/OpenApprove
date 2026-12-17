'use client'

import { LoaderCircle, type LucideIcon } from 'lucide-react'
import { useLinkStatus } from 'next/link'

import { cn } from '@/lib/utils'

/**
 * In-link loading feedback. Must be rendered inside a `<Link>`: shows a spinner while that
 * link's navigation is in progress, so a click is acknowledged at once.
 */
export function LinkPendingIcon({
  icon: Icon,
  className,
}: {
  icon: LucideIcon
  className?: string
}) {
  const { pending } = useLinkStatus()
  return pending ? (
    <LoaderCircle className={cn(className, 'animate-spin')} aria-label="Loading" />
  ) : (
    <Icon className={className} aria-hidden />
  )
}

/** Spinner that appears only while the surrounding `<Link>` is navigating. */
export function LinkSpinner({ className }: { className?: string }) {
  const { pending } = useLinkStatus()
  return pending ? (
    <LoaderCircle
      className={cn('size-4 shrink-0 animate-spin text-mint', className)}
      aria-label="Loading"
    />
  ) : null
}
