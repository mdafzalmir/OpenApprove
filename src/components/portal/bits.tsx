'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'

import { LinkSpinner } from '@/components/common/link-pending'
import { Pill } from '@/components/manage/bits'
import { daysBetween, formatDay, isValidYmd } from '@/lib/dates'
import { cn } from '@/lib/utils'

/** Small building blocks shared by the client portal tabs. */

/** Quiet text link to the full tab, with a spinner while it opens. */
export function SeeAll({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-medium text-teal hover:bg-mint/5"
    >
      {label}
      <LinkSpinner className="size-3.5" />
      <ArrowRight
        className="size-3.5 transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </Link>
  )
}

/** Days from today until `dueDate` (negative when late); null for a missing date. */
export function daysUntil(dueDate: string, today: string): number | null {
  return isValidYmd(dueDate) && isValidYmd(today) ? daysBetween(today, dueDate) : null
}

/** "Due today", "Overdue", "Due Fri 19 Dec"... always as text, colored by urgency. */
export function DueChip({ dueDate, today }: { dueDate: string; today: string }) {
  const days = daysUntil(dueDate, today)
  if (days === null) return null
  if (days < 0) return <Pill tone="rose">Overdue · {formatDay(dueDate)}</Pill>
  if (days === 0) return <Pill tone="amber">Due today</Pill>
  if (days === 1) return <Pill tone="amber">Due tomorrow</Pill>
  return <Pill tone="ice">Due {formatDay(dueDate)}</Pill>
}

/** Date block for lists: weekday over the day number. */
export function DateBlock({ ymd, className }: { ymd: string; className?: string }) {
  if (!isValidYmd(ymd)) return null
  const weekday = formatDay(ymd).split(' ')[0] ?? ''
  return (
    <span
      className={cn(
        'flex w-11 shrink-0 flex-col items-center rounded-lg bg-paper py-1 leading-tight',
        className,
      )}
    >
      <span className="text-[10px] font-medium text-muted-foreground uppercase">{weekday}</span>
      <span className="font-display text-lg text-teal tabular-nums">{Number(ymd.slice(8))}</span>
    </span>
  )
}
