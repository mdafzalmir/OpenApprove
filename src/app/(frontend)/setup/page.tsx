import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { AuthShell } from '@/components/common/auth-shell'
import { getSession, needsFirstUser } from '@/server/controllers/auth/auth.queries'
import { resolveLandingPath } from '@/server/controllers/auth/landing'
import { getPublicSettings } from '@/server/controllers/workspace/workspace.queries'

import { SetupForm } from './setup-form'

export const metadata: Metadata = { title: 'Create your account' }

/**
 * First-run setup: on a brand-new install (no logins at all) the owner creates their own staff
 * account here. Once any login exists, this page only sends people to log in.
 */
export default async function SetupPage() {
  const session = await getSession()
  if (session) redirect(resolveLandingPath(session.role))
  if (!(await needsFirstUser())) redirect('/login')

  const settings = await getPublicSettings()

  return (
    <AuthShell
      agencyName={settings.agencyName}
      tagline={settings.tagline}
      title="Create your account"
      description="You're the first person here, so this becomes the owner (staff) account. You can add clients and more staff afterwards."
    >
      <SetupForm />
    </AuthShell>
  )
}
