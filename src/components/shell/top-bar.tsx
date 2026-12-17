'use client'

import { AgencyMark } from '@/components/common/agency-mark'

import { ClientSwitcher } from './client-switcher'
import { useWorkspace } from './workspace-provider'

/** Sticky top bar: agency mark on mobile, client switcher for staff, client name for clients. */
export function TopBar() {
  const { shell, isStaff, selectedClient } = useWorkspace()

  return (
    <div className="pt-safe sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-300 items-center gap-3 px-4 nav:px-8">
        <AgencyMark name={shell.settings.agencyName} compact className="nav:hidden" />
        {isStaff ? (
          <ClientSwitcher className="min-w-0 flex-1 nav:flex-none" />
        ) : (
          <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground nav:flex-none">
            Hi {shell.session.name} ·{' '}
            <span className="font-medium text-ink">{selectedClient?.name}</span>
          </p>
        )}
      </div>
    </div>
  )
}
