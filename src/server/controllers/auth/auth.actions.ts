'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { COOKIES } from '@/lib/constants/app'
import { runAction, toActionError, type ActionResult } from '@/server/action-result'
import { createPublicContainer } from '@/server/modules/container'
import { getRequestContext } from '@/server/modules/context'
import { resolveLandingPath } from '@/server/services/AuthService'

import { clientIp, enforceRateLimit, resetRateLimit } from '../shared/rate-limit'
import { firstStaffSchema, loginSchema } from './auth.schemas'

/** State for `useActionState` on the login form. */
export type LoginState = ActionResult<null> | null

/**
 * Login form action: validate → rate limit (5 / 15 min per ip+email) → log in → redirect by role.
 */
export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    next: formData.get('next') || undefined,
  })
  if (!parsed.success) return toActionError(parsed.error)

  const { email, password, next } = parsed.data
  const limitKey = `${await clientIp()}:${email}`

  let destination: string
  try {
    await enforceRateLimit('login', limitKey)
    const { auth } = await createPublicContainer()
    const { role } = await auth.login(email, password)
    await resetRateLimit('login', limitKey)
    destination = resolveLandingPath(role, next)
  } catch (error) {
    return toActionError(error)
  }
  // redirect() throws, so it must stay outside the try/catch.
  redirect(destination)
}

/**
 * First-run owner signup (`/setup`): validate → rate limit (shares the login policy, per ip) →
 * create the first staff login only while none exists → log in → the workspace.
 */
export async function createFirstStaffAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = firstStaffSchema.safeParse({
    name: formData.get('name') ?? '',
    email: formData.get('email'),
    password: formData.get('password'),
    confirm: formData.get('confirm'),
  })
  if (!parsed.success) return toActionError(parsed.error)

  let destination: string
  try {
    await enforceRateLimit('login', `${await clientIp()}:setup`)
    const { auth } = await createPublicContainer()
    const { role } = await auth.createFirstStaff(parsed.data)
    destination = resolveLandingPath(role)
  } catch (error) {
    return toActionError(error)
  }
  redirect(destination)
}

/** Ends the session, forgets UI selections and returns to /login. */
export async function logoutAction(): Promise<void> {
  const { auth } = await createPublicContainer()
  await auth.logout()
  const jar = await cookies()
  jar.delete(COOKIES.selectedClient)
  redirect('/login')
}

/**
 * Slides the 30-day session forward. Called by the workspace at most once a day.
 * Returns ok=false when there is no session (the caller then does nothing).
 */
export async function refreshSessionAction(): Promise<ActionResult<{ refreshed: boolean }>> {
  return runAction(async () => {
    if (!(await getRequestContext())) return { refreshed: false }
    const { auth } = await createPublicContainer()
    return { refreshed: await auth.refresh() }
  })
}
