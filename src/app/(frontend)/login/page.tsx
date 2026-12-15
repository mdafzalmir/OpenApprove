import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { AgencyMark } from '@/components/common/agency-mark'
import { getSession } from '@/server/controllers/auth/auth.queries'
import { resolveLandingPath } from '@/server/controllers/auth/landing'
import { getPublicSettings } from '@/server/controllers/workspace/workspace.queries'

import { LoginForm } from './login-form'

export const metadata: Metadata = { title: 'Log in' }

interface Props {
  searchParams: Promise<{ next?: string | string[] }>
}

export default async function LoginPage({ searchParams }: Props) {
  const { next: rawNext } = await searchParams
  const next = typeof rawNext === 'string' ? rawNext : undefined

  const session = await getSession()
  if (session) redirect(resolveLandingPath(session.role, next))

  const settings = await getPublicSettings()

  return (
    <main className="grid min-h-svh nav:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-teal p-12 text-white nav:flex nav:flex-col nav:justify-between">
        <AgencyMark name={settings.agencyName} className="text-white" inverted />
        <div className="max-w-md animate-page-in">
          <h1 className="font-display text-5xl leading-tight text-white">
            Everything for your social media, in one calm place.
          </h1>
          <p className="mt-5 text-lg text-white/75">
            Approve posts, share files and see how your pages are doing. No long email threads.
          </p>
        </div>
        <p className="text-sm text-white/60">{settings.tagline ?? 'Client approval portal'}</p>
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-mint/20 blur-3xl"
        />
      </section>

      <section className="flex items-center justify-center px-5 py-10 pt-safe">
        <div className="w-full max-w-sm animate-page-in">
          <div className="mb-8 nav:hidden">
            <AgencyMark name={settings.agencyName} />
          </div>
          <h2 className="text-3xl">Welcome back</h2>
          <p className="mt-2 text-muted-foreground">Log in with the email and password you were given.</p>
          <LoginForm next={next} />
          {settings.contactWhatsApp || settings.contactPhone || settings.contactEmail ? (
            <p className="mt-8 text-sm text-muted-foreground">
              Trouble logging in?{' '}
              {settings.contactWhatsApp ? (
                <a
                  className="font-medium text-teal underline-offset-4 hover:underline"
                  href={`https://wa.me/${settings.contactWhatsApp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Message us on WhatsApp
                </a>
              ) : settings.contactPhone ? (
                <a className="font-medium text-teal" href={`tel:${settings.contactPhone}`}>
                  Call {settings.contactPhone}
                </a>
              ) : (
                <a className="font-medium text-teal" href={`mailto:${settings.contactEmail}`}>
                  Email {settings.contactEmail}
                </a>
              )}
            </p>
          ) : null}
        </div>
      </section>
    </main>
  )
}
