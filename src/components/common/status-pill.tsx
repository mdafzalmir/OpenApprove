import { POST_STATUS_CLIENT_LABELS, type PostStatus } from '@/lib/constants/content'
import { cn } from '@/lib/utils'

/** Status colors from steering 02. Always paired with a text label. */
const STYLES: Record<PostStatus, string> = {
  Planned: 'bg-ice text-ink',
  Draft: 'bg-line text-muted-foreground',
  'In review': 'bg-amber-100 text-amber-900',
  Approved: 'bg-mint/15 text-teal',
  'Revision requested': 'bg-rose-100 text-rose-900',
  Scheduled: 'bg-sky-100 text-sky-900',
  Published: 'bg-teal text-white',
}

/** Small marker color per status (calendar dots and chip edges); always shown next to text. */
export const STATUS_DOT: Record<PostStatus, string> = {
  Planned: 'bg-ink/30',
  Draft: 'bg-muted-foreground/40',
  'In review': 'bg-amber-400',
  Approved: 'bg-mint',
  'Revision requested': 'bg-rose-400',
  Scheduled: 'bg-sky-400',
  Published: 'bg-teal',
}

/** Chart fill per status (donuts); matches the pill and dot colors above. */
export const STATUS_CHART_COLOR: Record<PostStatus, string> = {
  Planned: '#c9c1b5',
  Draft: '#b7c0c0',
  'In review': '#f59e0b',
  Approved: 'var(--mint)',
  'Revision requested': '#fb7185',
  Scheduled: '#38bdf8',
  Published: 'var(--teal)',
}

interface Props {
  status: PostStatus
  /** Client users see friendlier wording ("Needs your approval"). */
  audience?: 'staff' | 'client'
  className?: string
}

export function StatusPill({ status, audience = 'staff', className }: Props) {
  const label = audience === 'client' ? POST_STATUS_CLIENT_LABELS[status] : status
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap',
        STYLES[status],
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  )
}
