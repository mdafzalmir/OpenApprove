'use client'

import { CalendarDays, ChevronLeft, ChevronRight, Images, LoaderCircle, Plus } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useMemo, useState, useTransition } from 'react'

import { STATUS_DOT, StatusPill } from '@/components/common/status-pill'
import { Button } from '@/components/ui/button'
import { useCreateParam } from '@/hooks/use-create-param'
import { usePendingPush } from '@/hooks/use-pending-push'
import { addMonths } from '@/lib/calendar/month-grid'
import { PLATFORM_LABELS, POST_STATUSES } from '@/lib/constants/content'
import { addDays, formatDay, formatMonth, monthKey, weekdayOf } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { postHref } from '@/lib/workspace/post-href'
import type { CalendarTabDTO, CalendarView } from '@/server/controllers/posts/posts.queries'
import type { PostDTO } from '@/server/dto'

import { AddButton } from '../bits'
import { CreatePostDialog, NextStepButton } from './post-dialogs'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const CHIPS_PER_DAY = 3

/**
 * Staff Calendar tab: a month grid (posts on their days) and a day view.
 * The server loads the whole visible month once. Moving between days or views inside it only
 * updates the URL (History API, no server request); changing month loads the next month.
 */
export function CalendarTab({ data, clientId }: { data: CalendarTabDTO; clientId: number }) {
  const router = useRouter()
  const pathname = usePathname()
  const [navigating, startNavigation] = useTransition()
  const [view, setView] = useState<CalendarView>(data.view)
  const [day, setDay] = useState(data.day)
  const [createOpen, setCreateOpen] = useCreateParam('post')
  const [createDate, setCreateDate] = useState<string | undefined>(undefined)
  const nav = usePendingPush()
  const openPost = (p: PostDTO) => nav.push(postHref('calendar', p, view), p.id)
  const busyId = data.posts.find((p) => nav.isBusy(p.id))?.id ?? null

  const firstDay = data.weeks[0]?.[0] ?? data.day
  const lastDay = data.weeks.at(-1)?.[6] ?? data.day

  const byDay = useMemo(() => {
    const map = new Map<string, PostDTO[]>()
    for (const p of data.posts) map.set(p.date, [...(map.get(p.date) ?? []), p])
    return map
  }, [data.posts])

  /** Writes view/day/month to the URL; `load` asks the server for another month. */
  const go = (next: { view: CalendarView; day: string; month?: string }, load: boolean) => {
    const params = new URLSearchParams(window.location.search)
    params.set('view', next.view)
    params.set('day', next.day)
    params.set('month', next.month ?? data.month)
    params.delete('new')
    const url = `${pathname}?${params.toString()}`
    if (load) startNavigation(() => router.push(url, { scroll: false }))
    else window.history.replaceState(null, '', url)
  }

  const showDay = (target: string, nextView: CalendarView = 'day') => {
    if (target >= firstDay && target <= lastDay) {
      setDay(target)
      setView(nextView)
      go({ view: nextView, day: target }, false)
    } else {
      go({ view: nextView, day: target, month: monthKey(target) }, true)
    }
  }

  const showMonth = (month: string) => go({ view: 'month', day: `${month}-01`, month }, true)

  const switchView = (next: CalendarView) => {
    setView(next)
    go({ view: next, day }, false)
  }

  const addOn = (date?: string) => {
    setCreateDate(date)
    setCreateOpen(true)
  }

  const isDay = view === 'day'

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <IconButton
            label={isDay ? 'Previous day' : 'Previous month'}
            onClick={() =>
              isDay ? showDay(addDays(day, -1)) : showMonth(addMonths(data.month, -1))
            }
          >
            <ChevronLeft className="size-5" />
          </IconButton>
          <h2 className="min-w-44 px-1 text-center text-xl tabular-nums" aria-live="polite">
            {isDay ? formatDay(day, { withYear: true }) : formatMonth(data.month)}
          </h2>
          <IconButton
            label={isDay ? 'Next day' : 'Next month'}
            onClick={() => (isDay ? showDay(addDays(day, 1)) : showMonth(addMonths(data.month, 1)))}
          >
            <ChevronRight className="size-5" />
          </IconButton>
        </div>
        <Button
          variant="outline"
          className="press h-11 rounded-xl bg-white"
          onClick={() =>
            isDay
              ? showDay(data.today)
              : monthKey(data.today) === data.month
                ? undefined
                : showMonth(monthKey(data.today))
          }
        >
          Today
        </Button>
        {navigating ? (
          <LoaderCircle className="size-5 animate-spin text-mint" aria-label="Loading" />
        ) : null}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Calendar view"
            className="flex rounded-xl border border-line bg-white p-1"
          >
            {(['month', 'day'] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => switchView(v)}
                className={cn(
                  'h-9 rounded-lg px-4 text-sm font-medium transition-colors',
                  view === v ? 'bg-mint/10 text-teal' : 'text-muted-foreground hover:text-ink',
                )}
              >
                {v === 'month' ? 'Month' : 'Day'}
              </button>
            ))}
          </div>
          <AddButton label="Add content" onClick={() => addOn()} />
        </div>
      </div>

      <div className={cn('transition-opacity duration-200', navigating && 'opacity-60')}>
        {isDay ? (
          <DayView
            day={day}
            today={data.today}
            posts={byDay.get(day) ?? []}
            byDay={byDay}
            onPickDay={(d) => showDay(d)}
            onOpen={openPost}
            busyId={busyId}
            onAdd={() => addOn(day)}
          />
        ) : (
          <MonthView
            weeks={data.weeks}
            month={data.month}
            today={data.today}
            byDay={byDay}
            onOpen={openPost}
            busyId={busyId}
            onPickDay={(d) => showDay(d)}
            onAdd={addOn}
          />
        )}
      </div>

      <StatusLegend />

      <CreatePostDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        clientId={clientId}
        defaults={data.defaults}
        date={createDate}
        origin="calendar"
      />
    </div>
  )
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-11 rounded-xl"
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </Button>
  )
}

function MonthView({
  weeks,
  month,
  today,
  byDay,
  onOpen,
  busyId,
  onPickDay,
  onAdd,
}: {
  weeks: string[][]
  month: string
  today: string
  byDay: Map<string, PostDTO[]>
  onOpen: (post: PostDTO) => void
  /** Post whose page is opening (shows a spinner on it). */
  busyId: number | null
  onPickDay: (day: string) => void
  onAdd: (day: string) => void
}) {
  return (
    <div
      role="grid"
      aria-label={formatMonth(month)}
      className="overflow-hidden rounded-2xl border border-line bg-white"
    >
      <div role="row" className="grid grid-cols-7 border-b border-line bg-paper/60">
        {WEEKDAYS.map((w) => (
          <div
            key={w}
            role="columnheader"
            className="px-2 py-2 text-center text-xs font-medium text-muted-foreground"
          >
            <span className="sm:hidden">{w[0]}</span>
            <span className="hidden sm:inline">{w}</span>
          </div>
        ))}
      </div>
      {weeks.map((week) => (
        <div
          key={week[0]}
          role="row"
          className="grid grid-cols-7 border-b border-line last:border-0"
        >
          {week.map((d) => {
            const posts = byDay.get(d) ?? []
            const inMonth = monthKey(d) === month
            const isToday = d === today
            const extra = posts.length - CHIPS_PER_DAY
            return (
              <div
                key={d}
                role="gridcell"
                // The whole cell opens the day view; the date number is the keyboard target.
                onClick={() => onPickDay(d)}
                className={cn(
                  'group relative min-h-16 cursor-pointer border-r border-line p-1 transition-colors last:border-0 hover:bg-mint/5 sm:min-h-32 sm:p-1.5',
                  !inMonth && 'bg-paper/50',
                )}
              >
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onPickDay(d)
                    }}
                    aria-label={`${formatDay(d)}: ${posts.length} item${posts.length === 1 ? '' : 's'}`}
                    className={cn(
                      'flex size-8 items-center justify-center rounded-full text-sm tabular-nums transition-colors hover:bg-accent',
                      !inMonth && 'text-muted-foreground',
                      isToday && 'bg-mint font-semibold text-white hover:bg-mint/90',
                    )}
                  >
                    {Number(d.slice(8))}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onAdd(d)
                    }}
                    aria-label={`Add content on ${formatDay(d)}`}
                    className="hidden size-7 items-center justify-center rounded-lg text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:bg-mint/10 hover:text-teal focus-visible:opacity-100 sm:flex"
                  >
                    <Plus className="size-4" />
                  </button>
                </div>

                {/* Phones: dots only; tapping the day opens the day view. */}
                {posts.length > 0 ? (
                  <span className="mt-1 flex flex-wrap gap-1 px-1 sm:hidden" aria-hidden>
                    {posts.slice(0, 4).map((p) => (
                      <span
                        key={p.id}
                        className={cn('size-2 rounded-full', STATUS_DOT[p.status])}
                      />
                    ))}
                  </span>
                ) : null}

                <ul className="mt-1 hidden gap-1 sm:grid">
                  {posts.slice(0, CHIPS_PER_DAY).map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onOpen(p)
                        }}
                        title={`${p.title} · ${p.status}`}
                        className="flex w-full items-center gap-1.5 rounded-md border border-line bg-white px-1.5 py-1 text-left text-xs transition-colors hover:border-mint hover:bg-mint/5"
                      >
                        {busyId === p.id ? (
                          <LoaderCircle
                            className="size-3 shrink-0 animate-spin text-mint"
                            aria-label="Opening"
                          />
                        ) : (
                          <span
                            aria-hidden
                            className={cn('size-2 shrink-0 rounded-full', STATUS_DOT[p.status])}
                          />
                        )}
                        <span className="min-w-0 flex-1 truncate text-ink">{p.title}</span>
                        <span className="sr-only">{p.status}</span>
                      </button>
                    </li>
                  ))}
                  {extra > 0 ? (
                    <li>
                      <span className="px-1.5 text-xs font-medium text-teal">+{extra} more</span>
                    </li>
                  ) : null}
                </ul>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

function DayView({
  day,
  today,
  posts,
  byDay,
  onPickDay,
  onOpen,
  busyId,
  onAdd,
}: {
  day: string
  today: string
  posts: PostDTO[]
  byDay: Map<string, PostDTO[]>
  onPickDay: (day: string) => void
  onOpen: (post: PostDTO) => void
  /** Post whose page is opening (shows a spinner on it). */
  busyId: number | null
  onAdd: () => void
}) {
  const weekStart = addDays(day, -((weekdayOf(day) + 6) % 7))
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))

  return (
    <div className="grid gap-4">
      <ol
        className="grid grid-cols-7 gap-1 rounded-2xl border border-line bg-white p-1.5"
        aria-label="This week"
      >
        {week.map((d, i) => {
          const count = byDay.get(d)?.length ?? 0
          const selected = d === day
          return (
            <li key={d}>
              <button
                type="button"
                onClick={() => onPickDay(d)}
                aria-current={selected ? 'date' : undefined}
                className={cn(
                  'flex h-16 w-full flex-col items-center justify-center gap-0.5 rounded-xl text-sm transition-colors',
                  selected ? 'bg-teal text-white' : 'hover:bg-accent',
                  !selected && d === today && 'text-mint',
                )}
              >
                <span
                  className={cn(
                    'text-[11px]',
                    selected ? 'text-white/75' : 'text-muted-foreground',
                  )}
                >
                  {WEEKDAYS[i]}
                </span>
                <span className="font-semibold tabular-nums">{Number(d.slice(8))}</span>
                <span
                  className={cn(
                    'h-3 text-[10px] tabular-nums',
                    selected ? 'text-white/80' : 'text-muted-foreground',
                  )}
                >
                  {count > 0 ? count : ''}
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      {posts.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-white/60 px-6 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-ice/60 text-teal">
            <CalendarDays className="size-6" aria-hidden />
          </span>
          <p className="mt-4 font-medium text-ink">Nothing planned on {formatDay(day)}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add a post, reel, carousel or story for this day.
          </p>
          <AddButton label="Add content on this day" onClick={onAdd} className="mt-5" />
        </div>
      ) : (
        <>
          <ul className="grid gap-3">
            {posts.map((p) => (
              <li key={p.id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpen(p)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onOpen(p)
                    }
                  }}
                  className="flex cursor-pointer flex-wrap items-start gap-3 rounded-2xl border border-line bg-white p-4 transition-colors hover:border-mint focus-visible:border-mint"
                >
                  {busyId === p.id ? (
                    <LoaderCircle
                      className="mt-0.5 size-4 shrink-0 animate-spin text-mint"
                      aria-label="Opening"
                    />
                  ) : (
                    <span
                      aria-hidden
                      className={cn('mt-1.5 size-2.5 shrink-0 rounded-full', STATUS_DOT[p.status])}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-ink">{p.title}</span>
                      <StatusPill status={p.status} />
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {p.type} · {p.platforms.map((pl) => PLATFORM_LABELS[pl]).join(' + ')}
                      <span className="ml-2 inline-flex items-center gap-1 tabular-nums">
                        <Images className="size-3.5" aria-hidden />{' '}
                        {p.media.length + p.links.length}
                      </span>
                    </p>
                    {p.caption ? (
                      <p className="mt-1.5 line-clamp-2 text-sm text-ink/80">{p.caption}</p>
                    ) : null}
                  </div>
                  <NextStepButton post={p} />
                </div>
              </li>
            ))}
          </ul>
          <Button
            variant="outline"
            className="press h-11 justify-self-start rounded-xl bg-white"
            onClick={onAdd}
          >
            <Plus className="size-4" aria-hidden /> Add content on this day
          </Button>
        </>
      )}
    </div>
  )
}

function StatusLegend() {
  return (
    <ul
      className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground"
      aria-label="Status colors"
    >
      {POST_STATUSES.map((s) => (
        <li key={s} className="flex items-center gap-1.5">
          <span aria-hidden className={cn('size-2 rounded-full', STATUS_DOT[s])} />
          {s}
        </li>
      ))}
    </ul>
  )
}
