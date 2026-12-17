'use client'

import { BadgeCheck, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useMemo, useState } from 'react'

import { EmptyState } from '@/components/common/empty-state'
import { LinkPendingIcon } from '@/components/common/link-pending'
import { STATUS_DOT, StatusPill } from '@/components/common/status-pill'
import { Day } from '@/components/manage/bits'
import { FileTile } from '@/components/manage/file-tile'
import { LinkEmbed } from '@/components/manage/link-embed'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { addMonths } from '@/lib/calendar/month-grid'
import { PLATFORM_LABELS, POST_STATUSES, POST_STATUS_CLIENT_LABELS } from '@/lib/constants/content'
import { formatDay, formatMonth, monthKey } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { OPEN_PARAM } from '@/lib/workspace/portal-href'
import type { PortalCalendarDTO } from '@/server/controllers/portal/portal.queries'
import type { PostDTO } from '@/server/dto'

import { Caption } from './caption'
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const monthHref = (month: string) => `/workspace/calendar?month=${month}`

/**
 * Client Calendar (read-only): a month grid from 900px and a day-by-day list below it (R6.4).
 * Tapping an item shows the creative and caption; items waiting for approval link to Approvals.
 */
export function PortalCalendar({ data }: { data: PortalCalendarDTO }) {
  const searchParams = useSearchParams()
  const requested = Number(searchParams.get(OPEN_PARAM))
  const [openId, setOpenId] = useState<number | null>(
    data.posts.some((p) => p.id === requested) ? requested : null,
  )
  const open = data.posts.find((p) => p.id === openId) ?? null

  const byDay = useMemo(() => {
    const map = new Map<string, PostDTO[]>()
    for (const p of data.posts) map.set(p.date, [...(map.get(p.date) ?? []), p])
    return map
  }, [data.posts])
  const inMonth = data.posts.filter((p) => monthKey(p.date) === data.month)
  const isCurrent = monthKey(data.today) === data.month

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <NavLink
          href={monthHref(addMonths(data.month, -1))}
          label="Previous month"
          icon={ChevronLeft}
        />
        <h3 className="min-w-44 px-1 text-center text-xl tabular-nums" aria-live="polite">
          {formatMonth(data.month)}
        </h3>
        <NavLink
          href={monthHref(addMonths(data.month, 1))}
          label="Next month"
          icon={ChevronRight}
        />
        {isCurrent ? null : (
          <Button asChild variant="outline" className="press h-11 rounded-xl bg-white">
            <Link href={monthHref(monthKey(data.today))}>This month</Link>
          </Button>
        )}
        <p className="ml-auto text-sm text-muted-foreground tabular-nums">
          {inMonth.length} item{inMonth.length === 1 ? '' : 's'} this month
        </p>
      </div>

      <div className="hidden nav:block">
        <MonthGrid data={data} byDay={byDay} onOpen={(p) => setOpenId(p.id)} />
      </div>
      <div className="nav:hidden">
        <Agenda
          posts={inMonth}
          today={data.today}
          month={data.month}
          onOpen={(p) => setOpenId(p.id)}
        />
      </div>

      <ul
        className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"
        aria-label="Status colors"
      >
        {POST_STATUSES.map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <span aria-hidden className={cn('size-2 rounded-full', STATUS_DOT[s])} />
            {POST_STATUS_CLIENT_LABELS[s]}
          </li>
        ))}
      </ul>

      <PostDetailsDialog post={open} onClose={() => setOpenId(null)} />
    </div>
  )
}

function NavLink({ href, label, icon }: { href: string; label: string; icon: typeof ChevronLeft }) {
  return (
    <Button asChild variant="ghost" size="icon" className="size-11 rounded-xl">
      <Link href={href} aria-label={label} scroll={false}>
        <LinkPendingIcon icon={icon} className="size-5" />
      </Link>
    </Button>
  )
}

function MonthGrid({
  data,
  byDay,
  onOpen,
}: {
  data: PortalCalendarDTO
  byDay: Map<string, PostDTO[]>
  onOpen: (p: PostDTO) => void
}) {
  return (
    <div
      role="grid"
      aria-label={formatMonth(data.month)}
      className="overflow-hidden rounded-2xl border border-line bg-white"
    >
      <div role="row" className="grid grid-cols-7 border-b border-line bg-paper/60">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            role="columnheader"
            className="px-2 py-2 text-center text-xs font-medium text-muted-foreground"
          >
            {w}
          </div>
        ))}
      </div>
      {data.weeks.map((week) => (
        <div
          key={week[0]}
          role="row"
          className="grid grid-cols-7 border-b border-line last:border-0"
        >
          {week.map((d) => {
            const posts = byDay.get(d) ?? []
            return (
              <div
                key={d}
                role="gridcell"
                aria-label={`${formatDay(d)}: ${posts.length} item${posts.length === 1 ? '' : 's'}`}
                className={cn(
                  'min-h-28 border-r border-line p-1.5 last:border-0',
                  monthKey(d) !== data.month && 'bg-paper/50',
                )}
              >
                <span
                  className={cn(
                    'flex size-7 items-center justify-center rounded-full text-sm tabular-nums',
                    monthKey(d) !== data.month && 'text-muted-foreground',
                    d === data.today && 'bg-mint font-semibold text-white',
                  )}
                >
                  {Number(d.slice(8))}
                </span>
                <ul className="mt-1 grid gap-1">
                  {/* Read-only, so every item is listed: a busy day just makes its row taller. */}
                  {posts.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => onOpen(p)}
                        title={`${p.title} · ${POST_STATUS_CLIENT_LABELS[p.status]}`}
                        className="flex w-full items-center gap-1.5 rounded-md border border-line bg-white px-1.5 py-1 text-left text-xs transition-colors hover:border-mint hover:bg-mint/5"
                      >
                        <span
                          aria-hidden
                          className={cn('size-2 shrink-0 rounded-full', STATUS_DOT[p.status])}
                        />
                        <span className="min-w-0 flex-1 truncate text-ink">{p.title}</span>
                        <span className="sr-only">{POST_STATUS_CLIENT_LABELS[p.status]}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

/** Phones: only days that have something, as a simple list. */
function Agenda({
  posts,
  today,
  month,
  onOpen,
}: {
  posts: PostDTO[]
  today: string
  month: string
  onOpen: (p: PostDTO) => void
}) {
  if (posts.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        title={`Nothing planned in ${formatMonth(month)}`}
        description="Planned posts, reels, carousels and stories show up here by date."
      />
    )
  }
  const days = [...new Set(posts.map((p) => p.date))]
  return (
    <ol className="grid gap-4">
      {days.map((d) => (
        <li key={d}>
          <h4
            className={cn(
              'mb-2 font-sans text-sm font-semibold',
              d === today ? 'text-mint' : 'text-ink',
            )}
          >
            {d === today ? 'Today · ' : ''}
            {formatDay(d)}
          </h4>
          <ul className="grid gap-2">
            {posts
              .filter((p) => p.date === d)
              .map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(p)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-line bg-white p-3 text-left transition-colors hover:border-mint"
                  >
                    <span
                      aria-hidden
                      className={cn('size-2.5 shrink-0 rounded-full', STATUS_DOT[p.status])}
                    />
                    <span className="grid min-w-0 flex-1 gap-1">
                      <span className="truncate font-medium text-ink">{p.title}</span>
                      <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        {p.type}
                        <StatusPill status={p.status} audience="client" />
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  </button>
                </li>
              ))}
          </ul>
        </li>
      ))}
    </ol>
  )
}

/** Read-only look at one planned item. */
function PostDetailsDialog({ post, onClose }: { post: PostDTO | null; onClose: () => void }) {
  return (
    <Dialog open={post !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto rounded-2xl border-line p-5 sm:max-w-2xl sm:p-6">
        {post ? (
          <>
            <DialogHeader className="text-left">
              <div className="flex flex-wrap items-center gap-2 pr-8">
                <DialogTitle className="font-display text-2xl text-teal">{post.title}</DialogTitle>
                <StatusPill status={post.status} audience="client" />
              </div>
              <DialogDescription>
                {post.type} for {post.platforms.map((p) => PLATFORM_LABELS[p]).join(' + ')} ·{' '}
                <Day ymd={post.date} withYear />
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4">
              {post.status === 'In review' ? (
                <div className="flex flex-wrap items-center gap-3 rounded-xl bg-amber-50 px-3 py-2.5">
                  <p className="min-w-0 flex-1 text-sm text-amber-900">
                    This one is waiting for your OK.
                  </p>
                  <Button
                    asChild
                    className="press h-11 rounded-xl bg-mint px-4 text-white hover:bg-mint/90"
                  >
                    <Link href={`/workspace/approvals?${OPEN_PARAM}=${post.id}`}>
                      <LinkPendingIcon icon={BadgeCheck} className="size-4" /> Review and approve
                    </Link>
                  </Button>
                </div>
              ) : null}

              {post.media.length > 0 ? (
                <div
                  className={
                    post.media.length === 1 ? 'max-w-sm' : 'grid grid-cols-2 gap-2 sm:grid-cols-3'
                  }
                >
                  {post.media.map((m) => (
                    <FileTile key={m.id} file={m} />
                  ))}
                </div>
              ) : null}
              {post.links.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {post.links.map((l) => (
                    <LinkEmbed key={l.id} link={l} />
                  ))}
                </div>
              ) : null}
              {post.media.length === 0 && post.links.length === 0 ? (
                <p className="rounded-xl bg-paper px-3 py-2.5 text-sm text-muted-foreground">
                  The team hasn&apos;t added the creative yet. You&apos;ll be asked to approve it
                  when it&apos;s ready.
                </p>
              ) : null}

              {post.caption ? <Caption text={post.caption} /> : null}
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
