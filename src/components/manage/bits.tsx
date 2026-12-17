'use client'

import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'

import { useWorkspace } from '@/components/shell/workspace-provider'
import { Button } from '@/components/ui/button'
import { APP_TIMEZONE } from '@/lib/constants/app'
import { formatDay, isValidYmd } from '@/lib/dates'
import { cn } from '@/lib/utils'

/** The one primary action of a management page (steering 01, rule 1). */
export function AddButton({
  label,
  onClick,
  className,
}: {
  label: string
  onClick: () => void
  className?: string
}) {
  return (
    <Button
      onClick={onClick}
      className={cn(
        'press h-11 rounded-xl bg-mint px-4 text-white shadow-sm hover:bg-mint/90',
        className,
      )}
    >
      <Plus className="size-4" aria-hidden />
      {label}
    </Button>
  )
}

const TONES = {
  mint: 'bg-mint/15 text-teal',
  amber: 'bg-amber-100 text-amber-900',
  rose: 'bg-rose-100 text-rose-900',
  sky: 'bg-sky-100 text-sky-900',
  teal: 'bg-teal text-white',
  ice: 'bg-ice text-ink',
  line: 'bg-line text-muted-foreground',
} as const

/** Small status label; always text, never color alone. */
export function Pill({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap',
        TONES[tone],
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current opacity-70" />
      {children}
    </span>
  )
}

/** Client name for a row, from the shell's client list. */
export function ClientName({ id }: { id: number | null }) {
  const { shell } = useWorkspace()
  const client = id === null ? undefined : shell.clients.find((c) => c.id === id)
  return <span className="text-muted-foreground">{client?.name ?? '-'}</span>
}

/** `Thu 17 Dec` for a `YYYY-MM-DD` day, or a dash. */
export function Day({ ymd, withYear }: { ymd: string; withYear?: boolean }) {
  return (
    <span className="whitespace-nowrap tabular-nums">
      {ymd && isValidYmd(ymd) ? formatDay(ymd, { withYear }) : '-'}
    </span>
  )
}

/** Short date for an ISO timestamp, in the app's locale style. */
export function Timestamp({ iso }: { iso: string }) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return <span>-</span>
  return (
    <time dateTime={iso} className="whitespace-nowrap tabular-nums">
      {new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: APP_TIMEZONE,
      }).format(date)}
    </time>
  )
}

/** Hidden input helper. */
export function Hidden({ name, value }: { name: string; value: string | number }) {
  return <input type="hidden" name={name} value={value} />
}
