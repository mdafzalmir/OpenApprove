import 'server-only'

import { AssetRequestRepository } from '@/server/repositories/AssetRequestRepository'
import { AuthRepository } from '@/server/repositories/AuthRepository'
import { ClientRepository } from '@/server/repositories/ClientRepository'
import { PostRepository } from '@/server/repositories/PostRepository'
import { SettingsRepository } from '@/server/repositories/SettingsRepository'
import { AuthService } from '@/server/services/AuthService'
import { WorkspaceService } from '@/server/services/WorkspaceService'

import { toActor, type RequestContext } from './context'
import { getPayloadClient } from './payload'

/**
 * Wires repositories and services for one authenticated request.
 * Plain factory functions: no DI library, easy to replace with fakes in tests.
 */
export function createContainer(ctx: RequestContext) {
  const repos = {
    settings: new SettingsRepository(ctx.payload),
    clients: new ClientRepository(ctx),
    posts: new PostRepository(ctx),
    assetRequests: new AssetRequestRepository(ctx),
  }
  const actor = toActor(ctx)

  return {
    repos,
    workspace: new WorkspaceService(repos, actor),
  }
}

export type Container = ReturnType<typeof createContainer>

/** Services that run without a session (login, public settings). */
export async function createPublicContainer() {
  const payload = await getPayloadClient()
  return {
    auth: new AuthService(new AuthRepository()),
    settings: new SettingsRepository(payload),
  }
}
