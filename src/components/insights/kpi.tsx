import { TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react'
import Link from 'next/link'

import { LinkSpinner } from '@/components/common/link-pending'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

const fmt = new Intl.NumberFormat('en-IN')
const compact = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 })

/** Big number with a label, optional % change and a one-line note. */
export function Kpi({
  icon: Icon,
  label,
  value,
  change,
  note,
  tone = 'default',
  href,
}: {
  icon: LucideIcon
  label: string
  value: number
  /** Percent change vs the previous month; null hides it. */
  change?: number | null
  note?: ReactNode
  tone?: 'default' | 'warn'
  href?: string
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
          {label}
          {href ? <LinkSpinner className="size-3.5" /> : null}
        </span>
        <span
          className={cn(
            'flex size-8 items-center justify-center rounded-lg',
            tone === 'warn' ? 'bg-amber-100 text-amber-900' : 'bg-mint/10 text-teal',
          )}
        >
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-baseline gap-2">
        <span className="font-display text-3xl text-teal tabular-nums" title={fmt.format(value)}>
          {value >= 100_000 ? compact.format(value) : fmt.format(value)}
        </span>
        {change !== undefined && change !== null ? (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium tabular-nums',
              change >= 0 ? 'bg-mint/15 text-teal' : 'bg-rose-100 text-rose-900',
            )}
          >
            {change >= 0 ? (
              <TrendingUp className="size-3" aria-hidden />
            ) : (
              <TrendingDown className="size-3" aria-hidden />
            )}
            {change >= 0 ? '+' : ''}
            {change}%<span className="sr-only"> vs previous month</span>
          </span>
        ) : null}
      </div>
      {note ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
    </>
  )
  const className = 'block rounded-2xl border border-line bg-white p-4'
  return href ? (
    <Link href={href} className={cn(className, 'transition-colors hover:border-mint')}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  )
}

/** White card with a heading for a chart or list. */
export function Panel({
  title,
  description,
  children,
  className,
}: {
  title: string
  description?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('rounded-2xl border border-line bg-white p-4 sm:p-5', className)}>
      <h2 className="text-lg">{title}</h2>
      {description ? <p className="mt-0.5 text-sm text-muted-foreground">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  )
}
