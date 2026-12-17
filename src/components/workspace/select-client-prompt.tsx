'use client'

import { ArrowRight, Users } from 'lucide-react'
import { useMemo } from 'react'

import { EmptyState } from '@/components/common/empty-state'
import { AddButton } from '@/components/manage/bits'
import { NEW_CLIENT_PARAM } from '@/components/manage/new-client-dialog'
import { useWorkspace } from '@/components/shell/workspace-provider'
import { useCreateParam } from '@/hooks/use-create-param'
import { cn } from '@/lib/utils'
import type { BadgeCountsDTO } from '@/server/dto'

/** What each sidebar badge counts, in words, for the per-client count. */
const BADGE_LABEL: Record<keyof BadgeCountsDTO, (n: number) => string> = {
  approvals: (n) => `${n} need${n === 1 ? 's' : ''} your update`,
  requests: (n) => `${n} open request${n === 1 ? '' : 's'}`,
}

/**
 * Shown to staff on client-specific tabs while "All clients" is selected: one tap to pick.
 * On tabs with a sidebar badge, each client shows its own count and clients with something
 * pending come first, so the badge total is easy to trace back.
 */
export function SelectClientPrompt({ tabLabel }: { tabLabel: string }) {
  const { shell, selectClient, navItems, activeTab } = useWorkspace()
  const [, openNewClient] = useCreateParam(NEW_CLIENT_PARAM)
  const badge = navItems.find((i) => i.key === activeTab)?.badge

  const rows = useMemo(() => {
    const withCounts = shell.clients.map((c) => ({
      client: c,
      count: badge ? (shell.badges.byClient[c.id]?.[badge] ?? 0) : 0,
    }))
    // Stable sort: pending first, then the usual name order.
    return badge
      ? [...withCounts].sort(
          (a, b) => Number(b.count > 0) - Number(a.count > 0) || b.count - a.count,
        )
      : withCounts
  }, [shell.clients, shell.badges.byClient, badge])
  const pending = rows.filter((r) => r.count > 0).length

  if (shell.clients.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No clients yet"
        description="Add your first client. Their login and 30-day calendar are created for you."
        action={<AddButton label="Add client" onClick={() => openNewClient(true)} />}
      />
    )
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-5 nav:p-6">
      <h2 className="text-xl">Pick a client to see their {tabLabel.toLowerCase()}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {badge && pending > 0
          ? `${pending} client${pending === 1 ? ' has' : 's have'} something waiting. You can switch any time from the top bar.`
          : 'You can switch any time from the top bar.'}
      </p>
      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
        {rows.map(({ client: c, count }) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => selectClient(c.id)}
              className={cn(
                'press group flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors hover:border-mint hover:bg-mint/5',
                count > 0 ? 'border-mint/40 bg-mint/5' : 'border-line',
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{c.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {badge && count > 0 ? BADGE_LABEL[badge](count) : (c.business ?? c.status)}
                </span>
              </span>
              {badge ? (
                <span
                  className={cn(
                    'flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full px-2 text-sm font-semibold tabular-nums',
                    count > 0 ? 'bg-mint text-white' : 'bg-line/70 text-muted-foreground',
                  )}
                  aria-label={BADGE_LABEL[badge](count)}
                >
                  {count}
                </span>
              ) : null}
              <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-mint" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
