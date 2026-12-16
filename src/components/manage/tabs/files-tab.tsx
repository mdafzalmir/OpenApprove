'use client'

import { Download, LoaderCircle, Upload } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'

import { useWorkspace } from '@/components/shell/workspace-provider'
import { FILE_SECTIONS, type FileSection } from '@/lib/constants/manage'
import { cn } from '@/lib/utils'
import type { FilesTabDTO } from '@/server/controllers/files/files.queries'

import { DocumentsPanel } from './documents-panel'
import { RequestsPanel } from './requests-panel'

const LABELS: Record<FileSection, string> = {
  requests: 'From the client',
  shared: 'Share to client',
}

/** Reads the open section from the URL so the switcher and the panels agree. */
function useSection(initial: FileSection): FileSection {
  const raw = useSearchParams().get('section')
  return FILE_SECTIONS.includes(raw as FileSection) ? (raw as FileSection) : initial
}

/**
 * Staff Files tab: every file exchanged with one client, in two directions. Both lists are
 * loaded, so switching sections is instant unless a search or filter has to be cleared.
 */
export function FilesTab({ data, clientId }: { data: FilesTabDTO; clientId: number }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()
  const section = useSection(data.section)
  const { badges } = useWorkspace()

  const choose = (next: FileSection) => {
    if (next === section) return
    const params = new URLSearchParams(searchParams.toString())
    const narrowed = ['q', 'page', 'status'].some((k) => params.has(k))
    for (const k of ['q', 'page', 'status', 'new']) params.delete(k)
    params.set('section', next)
    const url = `${pathname}?${params.toString()}`
    // A search or filter on the current list has to be undone on the server; otherwise both lists are already here.
    if (narrowed) startTransition(() => router.replace(url, { scroll: false }))
    else window.history.replaceState(null, '', url)
  }

  const counts: Record<FileSection, number> = {
    requests: data.requests.list.total,
    shared: data.shared.list.total,
  }

  const switcher = (
    <div
      role="tablist"
      aria-label="Files"
      className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-paper/60 p-0.5"
    >
      {FILE_SECTIONS.map((s) => {
        const Icon = pending && s !== section ? LoaderCircle : s === 'requests' ? Download : Upload
        const active = s === section
        const open = s === 'requests' ? badges.requests : 0
        return (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => choose(s)}
            className={cn(
              'inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm transition-colors',
              active
                ? 'bg-white font-medium text-teal shadow-sm'
                : 'text-muted-foreground hover:text-ink',
            )}
          >
            <Icon
              className={cn('size-4', Icon === LoaderCircle && 'animate-spin text-mint')}
              aria-hidden
            />
            {LABELS[s]}
            <span
              className={cn(
                'rounded-full px-1.5 text-xs tabular-nums',
                active ? 'bg-ice/70 text-ink' : 'bg-line/70',
              )}
            >
              {counts[s]}
            </span>
            {open > 0 ? (
              <span className="rounded-full bg-mint px-1.5 text-[11px] text-white tabular-nums">
                {open} open
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )

  return (
    <>
      <div hidden={section !== 'requests'}>
        <RequestsPanel data={data.requests} clientId={clientId} heading={switcher} />
      </div>
      <div hidden={section !== 'shared'}>
        <DocumentsPanel data={data.shared} clientId={clientId} heading={switcher} />
      </div>
    </>
  )
}
