'use client'

import { ArrowRight, Users } from 'lucide-react'
import Link from 'next/link'

import { EmptyState } from '@/components/common/empty-state'
import { useWorkspace } from '@/components/shell/workspace-provider'

/** Shown to staff on client-specific tabs while "All clients" is selected: one tap to pick. */
export function SelectClientPrompt({ tabLabel }: { tabLabel: string }) {
  const { shell, selectClient } = useWorkspace()

  if (shell.clients.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No clients yet"
        description="Add your first client in the admin panel. Their calendar is created for you."
        action={
          <Link
            href="/admin/collections/clients/create"
            prefetch={false}
            className="font-medium text-teal underline-offset-4 hover:underline"
          >
            Add a client
          </Link>
        }
      />
    )
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-5 nav:p-6">
      <h2 className="text-xl">Pick a client to see their {tabLabel.toLowerCase()}</h2>
      <p className="mt-1 text-sm text-muted-foreground">You can switch any time from the top bar.</p>
      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
        {shell.clients.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => selectClient(c.id)}
              className="press group flex w-full items-center gap-3 rounded-xl border border-line px-4 py-3 text-left transition-colors hover:border-mint hover:bg-mint/5"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{c.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{c.business ?? c.status}</span>
              </span>
              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-mint" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
