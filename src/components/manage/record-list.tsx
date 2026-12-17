'use client'

import { ChevronRight, LoaderCircle, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { EmptyState } from '@/components/common/empty-state'
import { cn } from '@/lib/utils'

export interface Column<T> {
  key: string
  header: string
  cell: (row: T) => ReactNode
  className?: string
  /** Hidden in the stacked phone layout (still shown on wider screens). */
  hideOnMobile?: boolean
}

interface Props<T> {
  rows: T[]
  columns: Column<T>[]
  rowKey: (row: T) => string | number
  /** Opens the row (edit dialog or page). Rows become keyboard-focusable buttons. */
  onOpen?: (row: T) => void
  /** Row currently opening (navigation in progress): shows a spinner on that row. */
  busyKey?: string | number | null
  /** Right-most cell, e.g. quick actions. Clicks here do not open the row. */
  actions?: (row: T) => ReactNode
  empty: { icon: LucideIcon; title: string; description: string; action?: ReactNode }
  /** No outer border: the list sits inside a ListPanel. */
  bare?: boolean
}

/**
 * Management list: a table from 768px, stacked cards below (first column is the card title).
 * Tables on phones force sideways scrolling; cards do not.
 */
export function RecordList<T>({
  rows,
  columns,
  rowKey,
  onOpen,
  busyKey = null,
  actions,
  empty,
  bare,
}: Props<T>) {
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={empty.icon}
        title={empty.title}
        description={empty.description}
        action={empty.action}
        className={bare ? 'rounded-none border-0 bg-transparent py-12' : undefined}
      />
    )
  }

  const [first, ...rest] = columns
  const openProps = (row: T) =>
    onOpen
      ? {
          role: 'button' as const,
          tabIndex: 0,
          onClick: () => onOpen(row),
          onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onOpen(row)
            }
          },
        }
      : {}
  const showOpenCol = Boolean(onOpen)
  const rowIndicator = (row: T) =>
    busyKey !== null && busyKey === rowKey(row) ? (
      <LoaderCircle className="size-4 animate-spin text-mint" aria-label="Opening" />
    ) : (
      <ChevronRight
        className="size-4 text-muted-foreground/50 transition-transform group-hover/row:translate-x-0.5 group-hover/row:text-mint"
        aria-hidden
      />
    )

  return (
    <div className={cn('overflow-hidden', !bare && 'rounded-2xl border border-line bg-white')}>
      <table className="hidden w-full text-sm md:table">
        <thead className="border-b border-line bg-paper/60 text-left text-[11px] tracking-wider text-muted-foreground uppercase">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn('px-4 py-2.5 font-medium first:pl-5', c.className)}
              >
                {c.header}
              </th>
            ))}
            {actions ? (
              <th scope="col" className="px-4 py-2.5 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            ) : null}
            {showOpenCol ? (
              <th scope="col" className="w-10 pr-4">
                <span className="sr-only">Open</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              {...openProps(row)}
              className={cn(
                'group/row border-b border-line last:border-0',
                onOpen &&
                  'cursor-pointer transition-colors hover:bg-mint/4 focus-visible:bg-mint/5',
              )}
            >
              {columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-3 align-middle first:pl-5', c.className)}>
                  {c.cell(row)}
                </td>
              ))}
              {actions ? (
                <td
                  className="px-4 py-2 text-right whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  {actions(row)}
                </td>
              ) : null}
              {showOpenCol ? <td className="w-10 pr-4 text-right">{rowIndicator(row)}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-line md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} className="group/row flex items-start gap-3 px-4 py-3.5">
            <div {...openProps(row)} className={cn('min-w-0 flex-1', onOpen && 'cursor-pointer')}>
              {first ? <div className="font-medium text-ink">{first.cell(row)}</div> : null}
              <dl className="mt-1.5 grid gap-1 text-sm">
                {rest
                  .filter((c) => !c.hideOnMobile)
                  .map((c) => (
                    <div key={c.key} className="flex flex-wrap items-center gap-x-2">
                      <dt className="text-xs text-muted-foreground">{c.header}</dt>
                      <dd className="min-w-0">{c.cell(row)}</dd>
                    </div>
                  ))}
              </dl>
            </div>
            {actions ? <div className="shrink-0">{actions(row)}</div> : null}
            {showOpenCol ? <div className="shrink-0 self-center">{rowIndicator(row)}</div> : null}
          </li>
        ))}
      </ul>
    </div>
  )
}
