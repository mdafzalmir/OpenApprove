import type { ReactNode } from 'react'

import { AgencyMark } from './agency-mark'

/**
 * Two-panel layout of the sign-in pages (log in, first-run setup): teal brand panel on
 * desktop, then the form. Phones show only the form with the agency mark on top.
 */
export function AuthShell({
  agencyName,
  tagline,
  title,
  description,
  children,
}: {
  agencyName: string
  tagline: string | null
  title: string
  description: ReactNode
  children: ReactNode
}) {
  return (
    <main className="grid min-h-svh nav:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-teal p-12 text-white nav:flex nav:flex-col nav:justify-between">
        <AgencyMark name={agencyName} className="text-white" inverted />
        <div className="max-w-md animate-page-in">
          <p className="font-display text-5xl leading-tight text-white">Everything for your social media, in one calm place.</p>
          <p className="mt-5 text-lg text-white/75">Approve posts, share files and see how your pages are doing. No long email threads.</p>
        </div>
        <p className="text-sm text-white/60">{tagline ?? 'Client approval portal'}</p>
        <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-mint/20 blur-3xl" />
      </section>

      <section className="pt-safe flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm animate-page-in">
          <div className="mb-8 nav:hidden">
            <AgencyMark name={agencyName} />
          </div>
          <h1 className="text-3xl">{title}</h1>
          <p className="mt-2 text-muted-foreground">{description}</p>
          {children}
        </div>
      </section>
    </main>
  )
}
