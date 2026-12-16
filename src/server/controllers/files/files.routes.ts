import 'server-only'

import { z } from 'zod'

import { toActionError } from '@/server/action-result'
import { isAppError } from '@/server/errors'
import { createContainer } from '@/server/modules/container'
import { requireSession } from '@/server/modules/context'

import { enforceRateLimit } from '../shared/rate-limit'
import { presignSchema } from './files.schemas'

const NO_STORE = { 'Cache-Control': 'no-store' }

/**
 * POST /portal-api/uploads/presign: session → rate limit (30/min per user) → zod → signed PUT URL.
 * Responds with the same `{ ok, data | error }` shape as Server Actions.
 */
export async function handlePresign(request: Request): Promise<Response> {
  try {
    const ctx = await requireSession()
    await enforceRateLimit('presign', String(ctx.userId))
    const body: unknown = await request.json().catch(() => null)
    const input = presignSchema.parse(body)
    const data = await createContainer(ctx).assets.presign(input)
    return Response.json({ ok: true, data }, { headers: NO_STORE })
  } catch (error) {
    const status = isAppError(error) ? error.status : error instanceof z.ZodError ? 400 : 500
    return Response.json(toActionError(error), { status, headers: NO_STORE })
  }
}
