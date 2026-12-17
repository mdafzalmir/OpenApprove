'use client'

import {
  BadgeCheck,
  Building2,
  CalendarDays,
  Eye,
  Inbox,
  ListChecks,
  Megaphone,
  MousePointerClick,
  Send,
  Users,
} from 'lucide-react'
import Link from 'next/link'

import { LinkSpinner } from '@/components/common/link-pending'
import { STATUS_CHART_COLOR, StatusPill } from '@/components/common/status-pill'
import { useWorkspace } from '@/components/shell/workspace-provider'
import { Progress } from '@/components/ui/progress'
import { POST_STATUSES } from '@/lib/constants/content'
import { formatDay, formatMonth } from '@/lib/dates'
import { postHref } from '@/lib/workspace/post-href'
import type { OverviewDTO } from '@/server/dto'

import { ClientBars, Donut, TrendChart } from './charts-lazy'
import { Kpi, Panel } from './kpi'

const STATUS_COLOR = STATUS_CHART_COLOR

const fmt = new Intl.NumberFormat('en-IN')
/** "Thu" for a YYYY-MM-DD day. */
const weekdayShort = (ymd: string) => formatDay(ymd).split(' ')[0] ?? ''

/** Staff Overview: agency-wide (All clients) or one client, depending on the switcher. */
export function OverviewDashboard({ data }: { data: OverviewDTO }) {
  const { selectedClient, hrefFor, shell, selectClient } = useWorkspace()
  const one = selectedClient !== null
  const k = data.kpis
  const latest = data.latest
  const clientName = (id: number | null) => shell.clients.find((c) => c.id === id)?.name ?? ''

  return (
    <div className="grid gap-4 nav:gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {one ? (
          <Kpi
            icon={CalendarDays}
            label="Content this month"
            value={k.contentThisMonth}
            note={`${k.publishedThisMonth} published`}
            href={hrefFor('calendar')}
          />
        ) : (
          <Kpi
            icon={Building2}
            label="Active clients"
            value={k.activeClients}
            note={`${k.totalClients} in total`}
            href={hrefFor('clients')}
          />
        )}
        <Kpi
          icon={Eye}
          label="Views"
          value={latest?.values.views ?? 0}
          change={latest?.change.views}
          note={latest ? formatMonth(latest.month) : 'No numbers yet'}
        />
        <Kpi
          icon={Users}
          label="Reach"
          value={latest?.values.reach ?? 0}
          change={latest?.change.reach}
          note={latest ? formatMonth(latest.month) : 'No numbers yet'}
        />
        <Kpi
          icon={MousePointerClick}
          label="Engagement"
          value={latest?.values.engagement ?? 0}
          change={latest?.change.engagement}
          note={latest ? formatMonth(latest.month) : 'No numbers yet'}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          icon={BadgeCheck}
          label="Waiting on client"
          value={k.waitingOnClient}
          note="Creatives in review"
          href={hrefFor('approvals')}
        />
        <Kpi
          icon={Send}
          label="Changes requested"
          value={k.changesRequested}
          tone={k.changesRequested > 0 ? 'warn' : 'default'}
          note="Need your update"
          href={hrefFor('approvals')}
        />
        <Kpi
          icon={Inbox}
          label="Open file requests"
          value={k.openRequests}
          href={hrefFor('files')}
        />
        <Kpi
          icon={ListChecks}
          label="Open tasks"
          value={k.openTasks}
          tone={k.overdueTasks > 0 ? 'warn' : 'default'}
          note={k.overdueTasks > 0 ? `${k.overdueTasks} overdue` : 'None overdue'}
          href={hrefFor('tasks')}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Results over 6 months"
          description={one ? selectedClient.name : 'All clients added together'}
          className="lg:col-span-2"
        >
          {latest ? (
            <TrendChart data={data.trend} metrics={['reach', 'views', 'engagement']} />
          ) : (
            <EmptyChart text="Add monthly numbers in Performance to see the trend." />
          )}
        </Panel>
        <Panel title="Content this month" description={formatMonth(data.month)}>
          {k.contentThisMonth > 0 ? (
            <>
              <Donut
                centerLabel="items"
                data={POST_STATUSES.map((s) => ({
                  key: s,
                  label: s,
                  value: data.statusThisMonth[s],
                  color: STATUS_COLOR[s],
                }))}
              />
              <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                {POST_STATUSES.filter((s) => data.statusThisMonth[s] > 0).map((s) => (
                  <li key={s} className="flex items-center gap-1.5">
                    <span
                      aria-hidden
                      className="size-2 rounded-full"
                      style={{ background: STATUS_COLOR[s] }}
                    />
                    <span className="flex-1 text-muted-foreground">{s}</span>
                    <span className="tabular-nums">{data.statusThisMonth[s]}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <EmptyChart text="Nothing is dated this month yet." />
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {one ? (
          <Panel
            title="Package progress"
            description={
              data.cycle
                ? `${data.cycle.packageName} · this 30-day cycle`
                : 'No package on this client'
            }
            className="lg:col-span-2"
          >
            {data.cycle && data.cycle.types.length > 0 ? (
              <ul className="grid gap-4">
                {data.cycle.types.map((t) => {
                  const pct =
                    t.target > 0 ? Math.min(100, Math.round((t.published / t.target) * 100)) : 100
                  return (
                    <li key={t.type}>
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="font-medium text-ink">{t.type}s</span>
                        <span className="text-muted-foreground tabular-nums">
                          {t.published} published · {t.planned} planned · {t.target} in package
                        </span>
                      </div>
                      <Progress
                        value={pct}
                        className="mt-1.5 h-2 bg-line [&>div]:bg-mint [&>div]:transition-[width] [&>div]:duration-500"
                        aria-label={`${t.type}s ${pct}% published`}
                      />
                    </li>
                  )
                })}
              </ul>
            ) : (
              <EmptyChart text="Pick a package for this client in Clients to track deliverables." />
            )}
          </Panel>
        ) : (
          <Panel
            title="Clients this month"
            description="Planned vs published content"
            className="lg:col-span-2"
          >
            {data.clients.length > 0 ? (
              <>
                <ClientBars
                  data={data.clients.map((c) => ({
                    name: c.name,
                    planned: c.planned,
                    published: c.published,
                  }))}
                />
                <table className="mt-4 w-full text-sm">
                  <thead className="text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="py-1.5 font-medium">Client</th>
                      <th className="py-1.5 text-right font-medium">Waiting</th>
                      <th className="py-1.5 text-right font-medium">Views</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.clients.map((c) => (
                      <tr key={c.clientId} className="border-t border-line">
                        <td className="py-2">
                          <button
                            type="button"
                            onClick={() => selectClient(c.clientId)}
                            className="font-medium text-teal hover:underline"
                          >
                            {c.name}
                          </button>
                        </td>
                        <td className="py-2 text-right tabular-nums">{c.waiting}</td>
                        <td className="py-2 text-right tabular-nums">{fmt.format(c.views)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : (
              <EmptyChart text="Add a client to see them here." />
            )}
          </Panel>
        )}

        <Panel
          title="Next 7 days"
          description={`${data.upcoming.length} item${data.upcoming.length === 1 ? '' : 's'}`}
        >
          {data.upcoming.length > 0 ? (
            <ul className="grid gap-2">
              {data.upcoming.slice(0, 8).map((p) => (
                <li key={p.id}>
                  <Link
                    href={postHref('calendar', p, 'day')}
                    className="flex items-start gap-3 rounded-xl border border-line p-2.5 transition-colors hover:border-mint"
                  >
                    <span className="flex w-11 shrink-0 flex-col items-center rounded-lg bg-paper py-1 leading-tight">
                      <span className="text-[10px] font-medium text-muted-foreground uppercase">
                        {weekdayShort(p.date)}
                      </span>
                      <span className="font-display text-lg text-teal tabular-nums">
                        {Number(p.date.slice(8))}
                      </span>
                    </span>
                    <span className="grid min-w-0 flex-1 gap-1">
                      <span className="truncate text-sm font-medium text-ink" title={p.title}>
                        {p.title}
                      </span>
                      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        <StatusPill status={p.status} className="max-w-full truncate" />
                        {one ? null : (
                          <span className="min-w-0 truncate text-xs text-muted-foreground">
                            {clientName(p.clientId)}
                          </span>
                        )}
                      </span>
                    </span>
                    <LinkSpinner className="mt-1" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyChart text="Nothing planned for the next week." icon />
          )}
        </Panel>
      </div>
    </div>
  )
}

function EmptyChart({ text, icon }: { text: string; icon?: boolean }) {
  return (
    <div className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-xl bg-paper px-4 py-8 text-center text-sm text-muted-foreground">
      {icon ? <Megaphone className="size-5" aria-hidden /> : null}
      {text}
    </div>
  )
}
