import { cn } from '@/lib/utils'

/** Up to two initials from the agency name, e.g. "Demo Agency" → "DA". */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const letters =
    words.length > 1 ? `${words[0]![0]}${words[1]![0]}` : (words[0] ?? '?').slice(0, 2)
  return letters.toUpperCase()
}

interface Props {
  name: string
  className?: string
  /** Light-on-dark styling for the teal sidebar and login panel. */
  inverted?: boolean
  /** Hide the name and show only the monogram (collapsed sidebar). */
  compact?: boolean
}

/** Agency monogram + name. No logo upload in v1: the monogram is generated from Settings. */
export function AgencyMark({ name, className, inverted, compact }: Props) {
  return (
    <div className={cn('flex min-w-0 items-center gap-3', className)}>
      <span
        aria-hidden
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-xl font-display text-lg font-semibold',
          inverted ? 'bg-mint text-white' : 'bg-teal text-white',
        )}
      >
        {initialsOf(name)}
      </span>
      {compact ? (
        <span className="sr-only">{name}</span>
      ) : (
        <span
          className={cn(
            'truncate font-display text-xl font-semibold',
            inverted ? 'text-white' : 'text-teal',
          )}
        >
          {name}
        </span>
      )}
    </div>
  )
}
