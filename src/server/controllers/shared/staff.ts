import 'server-only'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'

import { SEARCH_MAX_LENGTH } from '@/lib/constants/manage'
import { runAction, type ActionResult } from '@/server/action-result'
import { createContainer, type Container } from '@/server/modules/container'
import {
  requireSessionOrRedirect,
  requireStaff,
  toActor,
  type Actor,
} from '@/server/modules/context'
import { LANDING_PATH } from '@/server/services/AuthService'

import { zPage, zSearch } from './fields'

/** Raw `searchParams` of a page. */
export type RawSearchParams = Record<string, string | string[] | undefined>

/** First value of a search param. */
export function param(raw: RawSearchParams, key: string): string | undefined {
  const v = raw[key]
  return Array.isArray(v) ? v[0] : v
}

const listSchema = z.object({ q: zSearch(SEARCH_MAX_LENGTH), page: zPage })

/** Parsed `q` (search) and `page` params of a list. */
export function listParams(raw: RawSearchParams): { search: string | undefined; page: number } {
  const { q, page } = listSchema.parse({ q: param(raw, 'q'), page: param(raw, 'page') })
  return { search: q || undefined, page }
}

/**
 * For staff tab queries: the container for a staff session. Logged-out users go to /login,
 * client users to their landing tab.
 */
export async function staffContainer(path: string): Promise<Container> {
  const ctx = await requireSessionOrRedirect(path)
  if (ctx.role !== 'staff') redirect(LANDING_PATH[ctx.role])
  return createContainer(ctx)
}

/**
 * After a successful save: re-renders the current page and the workspace layout (lists and
 * sidebar badges), and drops cached copies of other workspace tabs so none shows old data.
 */
export function revalidateWorkspace(): void {
  revalidatePath('/workspace', 'layout')
}

/**
 * For staff actions: requires staff, runs `fn` with the container, converts errors to an
 * ActionResult, and revalidates the workspace on success.
 */
export async function staffMutation<T>(
  fn: (c: Container, actor: Actor) => Promise<T>,
): Promise<ActionResult<T>> {
  const result = await runAction(async () => {
    const ctx = await requireStaff()
    return fn(createContainer(ctx), toActor(ctx))
  })
  if (result.ok) revalidateWorkspace()
  return result
}
