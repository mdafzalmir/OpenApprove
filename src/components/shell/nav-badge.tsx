import { cn } from '@/lib/utils'

/** Small count bubble. Hidden at zero; caps at 99+. */
export function NavBadge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null
  return (
    <span
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-mint px-1.5 text-[11px] leading-none font-semibold text-white tabular-nums',
        className,
      )}
    >
      {count > 99 ? '99+' : count}
      <span className="sr-only"> need attention</span>
    </span>
  )
}
