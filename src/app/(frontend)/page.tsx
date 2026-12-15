import { redirect } from 'next/navigation'

import { getSession } from '@/server/controllers/auth/auth.queries'
import { LANDING_PATH } from '@/server/controllers/auth/landing'

/** `/` sends people straight to where they work. */
export default async function Home() {
  const session = await getSession()
  redirect(session ? LANDING_PATH[session.role] : '/login')
}
