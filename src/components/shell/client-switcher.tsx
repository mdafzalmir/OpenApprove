'use client'

import { Check, ChevronsUpDown, LoaderCircle, Search, Users } from 'lucide-react'
import { useMemo, useState } from 'react'

import { AddButton } from '@/components/manage/bits'
import { NEW_CLIENT_PARAM } from '@/components/manage/new-client-dialog'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useCreateParam } from '@/hooks/use-create-param'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { cn } from '@/lib/utils'

import { useWorkspace } from './workspace-provider'

const STATUS_DOT = {
  Active: 'bg-mint',
  Onboarding: 'bg-amber-400',
  Paused: 'bg-line',
} as const

/** Staff-only searchable client picker. Filters with a 300ms debounce. */
export function ClientSwitcher({ className }: { className?: string }) {
  const { shell, selectedClient, selectClient, switching } = useWorkspace()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const debounced = useDebouncedValue(query)
  const [, openNewClient] = useCreateParam(NEW_CLIENT_PARAM)
  const noClients = shell.clients.length === 0

  const matches = useMemo(() => {
    const q = debounced.trim().toLowerCase()
    if (!q) return shell.clients
    return shell.clients.filter(
      (c) => c.name.toLowerCase().includes(q) || (c.business ?? '').toLowerCase().includes(q),
    )
  }, [debounced, shell.clients])

  const choose = (id: number | null) => {
    setOpen(false)
    setQuery('')
    if (id !== (selectedClient?.id ?? null)) selectClient(id)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            'press h-10 max-w-[16rem] justify-between gap-2 rounded-xl bg-white px-3',
            className,
          )}
          aria-label="Choose client"
        >
          {switching ? (
            <LoaderCircle className="size-4 shrink-0 animate-spin text-mint" aria-hidden />
          ) : (
            <Users className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          )}
          <span className="truncate font-medium">{selectedClient?.name ?? 'All clients'}</span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(20rem,calc(100vw-2rem))] p-0">
        {noClients ? (
          <div className="grid gap-3 p-4 text-center">
            <span className="mx-auto flex size-10 items-center justify-center rounded-xl bg-ice/60 text-teal">
              <Users className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-medium text-ink">No clients yet</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Add your first client to start planning their content.
              </p>
            </div>
            <AddButton
              label="Add client"
              className="w-full"
              onClick={() => {
                setOpen(false)
                openNewClient(true)
              }}
            />
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 border-b border-line px-3">
              <Search className="size-4 text-muted-foreground" aria-hidden />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search clients"
                className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                aria-label="Search clients"
              />
            </div>
            <ul role="listbox" aria-label="Clients" className="max-h-80 overflow-y-auto p-1.5">
              <SwitcherOption
                label="All clients"
                hint="Agency overview"
                selected={!selectedClient}
                onSelect={() => choose(null)}
              />
              {matches.map((c) => (
                <SwitcherOption
                  key={c.id}
                  label={c.name}
                  hint={c.business ?? c.status}
                  dot={STATUS_DOT[c.status]}
                  selected={selectedClient?.id === c.id}
                  onSelect={() => choose(c.id)}
                />
              ))}
              {matches.length === 0 ? (
                <li className="px-3 py-6 text-center text-sm text-muted-foreground">
                  {debounced.trim() ? `No client matches “${debounced.trim()}”.` : 'Searching…'}
                </li>
              ) : null}
            </ul>
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}

function SwitcherOption(props: {
  label: string
  hint: string
  dot?: string
  selected: boolean
  onSelect: () => void
}) {
  return (
    <li role="option" aria-selected={props.selected}>
      <button
        type="button"
        onClick={props.onSelect}
        className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-accent focus-visible:bg-accent"
      >
        <span aria-hidden className={cn('size-2 shrink-0 rounded-full', props.dot ?? 'bg-teal')} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{props.label}</span>
          <span className="block truncate text-xs text-muted-foreground">{props.hint}</span>
        </span>
        {props.selected ? <Check className="size-4 text-mint" aria-hidden /> : null}
      </button>
    </li>
  )
}
