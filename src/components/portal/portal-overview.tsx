'use client'

import {
  BadgeCheck,
  ChevronRight,
  CircleCheck,
  Download,
  Eye,
  FileText,
  ListChecks,
  Mail,
  Megaphone,
  Phone,
  Upload,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { FaWhatsapp } from 'react-icons/fa6'

import { LinkSpinner } from '@/components/common/link-pending'
import { STATUS_CHART_COLOR, StatusPill } from '@/components/common/status-pill'
import { Donut, TrendChart } from '@/components/insights/charts-lazy'
import { Kpi, Panel } from '@/components/insights/kpi'
import { Timestamp } from '@/components/manage/bits'
import { useWorkspace } from '@/components/shell/workspace-provider'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { POST_STATUSES, POST_STATUS_CLIENT_LABELS } from '@/lib/constants/content'
import { PORTAL_TREND_MONTHS, PORTAL_UPCOMING_DAYS } from '@/lib/constants/portal'
import { formatDay, formatMonth } from '@/lib/dates'
import { OPEN_PARAM, portalPostHref } from '@/lib/workspace/portal-href'
import type { PortalHomeDTO } from '@/server/dto'

import { DateBlock, DueChip, SeeAll, daysUntil } from './bits'

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/**
 * Client Overview (landing page), laid out like the staff Overview: a row of numbers that
 * link to their tabs, then panels for what needs the client, what is coming, results and
 * plan progress. No page title: the sidebar already says where you are.
 */
export function PortalOverview({ data }: { data: PortalHomeDTO }) {
  const firstApproval = data.approvals.items[0]
  const firstRequest = data.requests.items[0]
  const firstTask = data.tasks.items[0]
  const lateRequest = firstRequest ? (daysUntil(firstRequest.dueDate, data.today) ?? 0) < 0 : false
  const lateTask = firstTask ? (daysUntil(firstTask.dueDate, data.today) ?? 0) < 0 : false
  const results = data.results
  const contentThisMonth = POST_STATUSES.reduce((sum, s) => sum + data.statusThisMonth[s], 0)

  return (
    <div className="grid gap-4 nav:gap-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          icon={BadgeCheck}
          label="To approve"
          value={data.approvals.total}
          tone={data.approvals.total > 0 ? 'warn' : 'default'}
          note={firstApproval ? `Next: ${firstApproval.title}` : 'All caught up'}
          href={approvalsHref(data)}
        />
        <Kpi
          icon={Upload}
          label="Files requested"
          value={data.requests.total}
          tone={lateRequest ? 'warn' : 'default'}
          note={firstRequest ? `Next due ${formatDay(firstRequest.dueDate)}` : 'Nothing needed'}
          href="/workspace/requests"
        />
        <Kpi
          icon={ListChecks}
          label="Your tasks"
          value={data.tasks.total}
          tone={lateTask ? 'warn' : 'default'}
          note={firstTask ? `Next due ${formatDay(firstTask.dueDate)}` : 'Nothing to do'}
          href="/workspace/tasks"
        />
        <Kpi
          icon={Eye}
          label="Views"
          value={results?.values.views ?? 0}
          change={results?.change.views}
          note={results ? formatMonth(results.month) : 'No numbers yet'}
          href="/workspace/performance"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <NeedsYou data={data} className="lg:col-span-2" />
        <ComingUp data={data} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title={`Results over ${PORTAL_TREND_MONTHS} months`}
          description="Reach, views and interactions"
          className="lg:col-span-2"
        >
          {results ? (
            <TrendChart data={data.trend} metrics={['reach', 'views', 'engagement']} />
          ) : (
            <EmptyChart text="Your monthly results appear here after the first month is recorded." />
          )}
        </Panel>
        <Panel title="Content this month" description={formatMonth(data.month)}>
          {contentThisMonth > 0 ? (
            <>
              <Donut
                centerLabel="items"
                data={POST_STATUSES.map((s) => ({
                  key: s,
                  label: POST_STATUS_CLIENT_LABELS[s],
                  value: data.statusThisMonth[s],
                  color: STATUS_CHART_COLOR[s],
                }))}
              />
              <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                {POST_STATUSES.filter((s) => data.statusThisMonth[s] > 0).map((s) => (
                  <li key={s} className="flex items-center gap-1.5">
                    <span
                      aria-hidden
                      className="size-2 rounded-full"
                      style={{ background: STATUS_CHART_COLOR[s] }}
                    />
                    <span className="flex-1 truncate text-muted-foreground">
                      {POST_STATUS_CLIENT_LABELS[s]}
                    </span>
                    <span className="tabular-nums">{data.statusThisMonth[s]}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <EmptyChart text="Nothing is planned this month yet." />
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <PlanProgress cycle={data.cycle} className="lg:col-span-2" />
        <SharedWithYou documents={data.documents} />
      </div>

      <ContactStrip />
    </div>
  )
}

function approvalsHref(data: PortalHomeDTO): string {
  const first = data.approvals.items[0]
  return data.approvals.total === 1 && first
    ? `/workspace/approvals?${OPEN_PARAM}=${first.id}`
    : '/workspace/approvals'
}

interface NeedRow {
  key: string
  icon: LucideIcon
  label: string
  detail: ReactNode
  href: string
  /** The one filled button on the page (steering 01, rule 1). */
  primary?: string
}

function NeedsYou({ data, className }: { data: PortalHomeDTO; className?: string }) {
  const rows: NeedRow[] = []
  const firstApproval = data.approvals.items[0]
  if (firstApproval) {
    rows.push({
      key: 'approvals',
      icon: BadgeCheck,
      label: `${plural(data.approvals.total, 'creative')} to approve`,
      detail: `${firstApproval.title} · ${formatDay(firstApproval.date)}`,
      href: approvalsHref(data),
      primary: 'Review',
    })
  }
  const firstRequest = data.requests.items[0]
  if (firstRequest) {
    rows.push({
      key: 'requests',
      icon: Upload,
      label: `${plural(data.requests.total, 'file request')} from the team`,
      detail: (
        <>
          <span className="truncate">{firstRequest.title}</span>{' '}
          <DueChip dueDate={firstRequest.dueDate} today={data.today} />
        </>
      ),
      href: '/workspace/requests',
    })
  }
  const firstTask = data.tasks.items[0]
  if (firstTask) {
    rows.push({
      key: 'tasks',
      icon: ListChecks,
      label: `${plural(data.tasks.total, 'task')} for you`,
      detail: (
        <>
          <span className="truncate">{firstTask.title}</span>{' '}
          <DueChip dueDate={firstTask.dueDate} today={data.today} />
        </>
      ),
      href: '/workspace/tasks',
    })
  }

  return (
    <Panel
      title="Needs you"
      description={rows.length > 0 ? 'Tap a row to take care of it' : 'Nothing is waiting on you'}
      className={className}
    >
      {rows.length === 0 ? (
        <div className="flex min-h-32 items-center gap-3 rounded-xl bg-mint/5 px-4 py-6">
          <CircleCheck className="size-6 shrink-0 text-mint" aria-hidden />
          <p className="text-sm text-muted-foreground">
            You&apos;re all caught up. New creatives to approve and file requests show up here.
          </p>
        </div>
      ) : (
        <ul className="grid gap-2">
          {rows.map((row) => (
            <li key={row.key}>
              <Link
                href={row.href}
                className="group flex min-h-16 items-center gap-3 rounded-xl border border-line px-3 py-2.5 transition-colors hover:border-mint"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-900">
                  <row.icon className="size-5" aria-hidden />
                </span>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="text-sm font-medium text-ink">{row.label}</span>
                  <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    {row.detail}
                  </span>
                </span>
                <LinkSpinner />
                {row.primary ? (
                  <span className="hidden h-10 items-center rounded-xl bg-mint px-4 text-sm font-medium text-white shadow-sm transition-colors group-hover:bg-mint/90 sm:inline-flex">
                    {row.primary}
                  </span>
                ) : (
                  <ChevronRight
                    className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

function ComingUp({ data }: { data: PortalHomeDTO }) {
  return (
    <Panel
      title={`Next ${PORTAL_UPCOMING_DAYS} days`}
      description={plural(data.upcoming.length, 'item')}
    >
      {data.upcoming.length === 0 ? (
        <EmptyChart text="Nothing planned for the next two weeks." icon />
      ) : (
        <ul className="grid gap-2">
          {data.upcoming.map((p) => (
            <li key={p.id}>
              <Link
                href={portalPostHref(p)}
                className="flex items-start gap-3 rounded-xl border border-line p-2.5 transition-colors hover:border-mint"
              >
                <DateBlock ymd={p.date} />
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="truncate text-sm font-medium text-ink" title={p.title}>
                    {p.title}
                  </span>
                  <span className="flex min-w-0 flex-wrap items-center gap-2">
                    <StatusPill
                      status={p.status}
                      audience="client"
                      className="max-w-full truncate"
                    />
                  </span>
                </span>
                <LinkSpinner className="mt-1" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex justify-end">
        <SeeAll href="/workspace/calendar" label="Open calendar" />
      </div>
    </Panel>
  )
}

function PlanProgress({ cycle, className }: { cycle: PortalHomeDTO['cycle']; className?: string }) {
  return (
    <Panel
      title="Package progress"
      description={
        cycle
          ? `${cycle.packageName} · ${formatDay(cycle.from)} to ${formatDay(cycle.to)}`
          : 'Your plan for this cycle'
      }
      className={className}
    >
      {cycle && cycle.types.length > 0 ? (
        <ul className="grid gap-4">
          {cycle.types.map((t) => {
            const pct =
              t.target > 0 ? Math.min(100, Math.round((t.published / t.target) * 100)) : 100
            return (
              <li key={t.type}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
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
        <EmptyChart text="Your package progress shows here once your plan is set up." />
      )}
    </Panel>
  )
}

function SharedWithYou({ documents }: { documents: PortalHomeDTO['documents'] }) {
  return (
    <Panel title="Shared with you" description="Latest documents from the team">
      {documents.length === 0 ? (
        <EmptyChart text="Reports, plans and contracts from the team appear here." />
      ) : (
        <ul className="grid gap-2">
          {documents.map((d) => (
            <li key={d.id} className="flex items-center gap-3 rounded-xl border border-line p-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-ice/60 text-teal">
                <FileText className="size-4" aria-hidden />
              </span>
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-sm font-medium text-ink">{d.title}</span>
                <span className="text-xs text-muted-foreground">
                  <Timestamp iso={d.createdAt} />
                </span>
              </span>
              {d.url ? (
                <Button asChild variant="ghost" size="icon" className="size-10 shrink-0 rounded-lg">
                  <a href={d.url} download aria-label={`Download ${d.title}`}>
                    <Download className="size-4" />
                  </a>
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex justify-end">
        <SeeAll href="/workspace/documents" label="All documents" />
      </div>
    </Panel>
  )
}

/** One-tap WhatsApp, call and email from the agency Settings. */
function ContactStrip() {
  const { shell } = useWorkspace()
  const { agencyName, contactWhatsApp, contactPhone, contactEmail } = shell.settings
  const whatsapp = contactWhatsApp?.replace(/\D/g, '')
  if (!whatsapp && !contactPhone && !contactEmail) return null

  return (
    <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 sm:px-5">
      <p className="min-w-0 flex-1 text-sm text-muted-foreground">
        Questions? <span className="font-medium text-ink">{agencyName}</span> is one message away.
      </p>
      <div className="flex flex-wrap gap-2">
        {whatsapp ? (
          <Button asChild variant="outline" className="press h-11 rounded-xl bg-white">
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer noopener">
              <FaWhatsapp className="size-4" aria-hidden /> WhatsApp
            </a>
          </Button>
        ) : null}
        {contactPhone ? (
          <Button asChild variant="outline" className="press h-11 rounded-xl bg-white">
            <a href={`tel:${contactPhone.replace(/[^\d+]/g, '')}`}>
              <Phone className="size-4" aria-hidden /> Call
            </a>
          </Button>
        ) : null}
        {contactEmail ? (
          <Button asChild variant="outline" className="press h-11 rounded-xl bg-white">
            <a href={`mailto:${contactEmail}`}>
              <Mail className="size-4" aria-hidden /> Email
            </a>
          </Button>
        ) : null}
      </div>
    </section>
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
