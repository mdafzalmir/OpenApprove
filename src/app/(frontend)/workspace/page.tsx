import { redirect } from 'next/navigation'

import { getSession } from '@/server/controllers/auth/auth.queries'
import { LANDING_PATH } from '@/server/controllers/auth/landing'

export default async function WorkspaceIndex() {
  const session = await getSession()
  redirect(session ? LANDING_PATH[session.role] : '/login?next=/workspace')
}
