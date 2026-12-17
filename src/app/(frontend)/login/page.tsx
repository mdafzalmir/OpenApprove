import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { AuthShell } from '@/components/common/auth-shell'
import { FIRST_USER_PATH, getSession, needsFirstUser } from '@/server/controllers/auth/auth.queries'
import { resolveLandingPath } from '@/server/controllers/auth/landing'
import { getPublicSettings } from '@/server/controllers/workspace/workspace.queries'

import { LoginForm } from './login-form'
import { LoginHelp } from './login-help'

export const metadata: Metadata = { title: 'Log in' }

interface Props {
  searchParams: Promise<{ next?: string | string[] }>
}

export default async function LoginPage({ searchParams }: Props) {
  const { next: rawNext } = await searchParams
  const next = typeof rawNext === 'string' ? rawNext : undefined

  const session = await getSession()
  if (session) redirect(resolveLandingPath(session.role, next))
  // Nobody can log in on a brand-new install: send the owner to create the first staff account.
  if (await needsFirstUser()) redirect(FIRST_USER_PATH)

  const settings = await getPublicSettings()

  return (
    <AuthShell
      agencyName={settings.agencyName}
      tagline={settings.tagline}
      title="Welcome back"
      description="Log in with the email and password you were given."
    >
      <LoginForm next={next} />
      <LoginHelp contact={settings} />
    </AuthShell>
  )
}
