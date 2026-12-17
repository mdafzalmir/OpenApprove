import 'server-only'

import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { cache } from 'react'

import { COOKIES } from '@/lib/constants/app'
import type { AgencySettingsDTO, ShellDTO, WorkspaceViewDTO } from '@/server/dto'
import { createContainer, createPublicContainer } from '@/server/modules/container'
import { requireSessionOrRedirect } from '@/server/modules/context'

import { toSessionDTO } from '../auth/auth.queries'

/**
 * App chrome data for the workspace layout. Redirects to /login when logged out.
 * Independent of the URL so it can be rendered by the layout.
 */
export const getShell = cache(async (): Promise<ShellDTO> => {
  const ctx = await requireSessionOrRedirect('/workspace')
  const remembered = (await cookies()).get(COOKIES.selectedClient)?.value ?? null
  return createContainer(ctx).workspace.getShell(toSessionDTO(ctx), remembered)
})

/**
 * The selected client for a tab page.
 * @param requestedClient raw `?client=` search param (`<id>` or `all`)
 * @param path current path, used for the post-login redirect
 */
export async function getWorkspaceView(
  requestedClient: string | undefined,
  path: string,
): Promise<WorkspaceViewDTO> {
  const ctx = await requireSessionOrRedirect(path)
  const remembered = (await cookies()).get(COOKIES.selectedClient)?.value ?? null
  return createContainer(ctx).workspace.getView(
    toSessionDTO(ctx),
    requestedClient ?? null,
    remembered,
  )
}

/** Public agency settings for the login page. Always rendered per request. */
export async function getPublicSettings(): Promise<AgencySettingsDTO> {
  await connection()
  const { settings } = await createPublicContainer()
  return settings.get()
}
