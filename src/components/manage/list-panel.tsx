import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/**
 * CMS-style list card: a header (title, count, the page's main button), a toolbar row
 * (search and filters), the list itself and an optional footer (paging).
 */
export function ListPanel({
  title,
  count,
  heading,
  action,
  toolbar,
  footer,
  children,
  className,
}: {
  title?: string
  count?: number
  /** Replaces title + count, e.g. a section switcher. */
  heading?: ReactNode
  action?: ReactNode
  toolbar?: ReactNode
  footer?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section
      className={cn(
        'overflow-hidden rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgb(0_59_70/0.04)]',
        className,
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        {heading ?? (
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate font-sans text-base font-semibold text-ink">{title}</h2>
            {count !== undefined ? (
              <span className="rounded-full bg-ice/70 px-2 py-0.5 text-xs font-medium text-ink tabular-nums">
                {count}
              </span>
            ) : null}
          </div>
        )}
        {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
      </header>
      {toolbar ? (
        <div className="border-y border-line bg-paper/50 px-4 py-2.5 sm:px-5">{toolbar}</div>
      ) : null}
      <div className={cn(!toolbar && 'border-t border-line')}>{children}</div>
      {footer ? <div className="border-t border-line px-4 py-2.5 sm:px-5">{footer}</div> : null}
    </section>
  )
}
