import 'server-only'

import { ActivityRepository } from '@/server/repositories/ActivityRepository'
import { AssetRequestRepository } from '@/server/repositories/AssetRequestRepository'
import { AuthRepository } from '@/server/repositories/AuthRepository'
import { ClientRepository } from '@/server/repositories/ClientRepository'
import { DocumentRepository } from '@/server/repositories/DocumentRepository'
import { MediaRepository } from '@/server/repositories/MediaRepository'
import { MonthlyMetricsRepository } from '@/server/repositories/MonthlyMetricsRepository'
import { PackageRepository } from '@/server/repositories/PackageRepository'
import { PostCommentRepository } from '@/server/repositories/PostCommentRepository'
import { PostRepository } from '@/server/repositories/PostRepository'
import { SettingsRepository } from '@/server/repositories/SettingsRepository'
import { StorageGateway } from '@/server/repositories/StorageGateway'
import { TaskRepository } from '@/server/repositories/TaskRepository'
import { UserRepository } from '@/server/repositories/UserRepository'
import { AccountService } from '@/server/services/AccountService'
import { ApprovalWorkflowService } from '@/server/services/ApprovalWorkflowService'
import { AssetRequestService } from '@/server/services/AssetRequestService'
import { AssetVaultService } from '@/server/services/AssetVaultService'
import { AuthService } from '@/server/services/AuthService'
import { ClientOnboardingService } from '@/server/services/ClientOnboardingService'
import { ClientPortalService } from '@/server/services/ClientPortalService'
import { ClientService } from '@/server/services/ClientService'
import { DemoDataService } from '@/server/services/DemoDataService'
import { InsightsService } from '@/server/services/InsightsService'
import { MetricsService } from '@/server/services/MetricsService'
import { PackageService } from '@/server/services/PackageService'
import { PostService } from '@/server/services/PostService'
import { SettingsService } from '@/server/services/SettingsService'
import { TaskService } from '@/server/services/TaskService'
import { UserService } from '@/server/services/UserService'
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
    packages: new PackageRepository(ctx),
    users: new UserRepository(ctx),
    posts: new PostRepository(ctx),
    comments: new PostCommentRepository(ctx),
    assetRequests: new AssetRequestRepository(ctx),
    tasks: new TaskRepository(ctx),
    media: new MediaRepository(ctx),
    documents: new DocumentRepository(ctx),
    metrics: new MonthlyMetricsRepository(ctx),
    activity: new ActivityRepository(ctx),
    storage: new StorageGateway(),
  }
  const actor = toActor(ctx)
  const clients = new ClientService(repos, actor)
  const insights = new InsightsService(repos, actor)

  return {
    repos,
    account: new AccountService(repos, actor),
    workspace: new WorkspaceService(repos, actor),
    clients,
    onboarding: new ClientOnboardingService(
      { ...repos, removeClient: (id) => clients.remove(id) },
      actor,
    ),
    packages: new PackageService(repos.packages, actor),
    posts: new PostService(repos, actor),
    approvals: new ApprovalWorkflowService(repos, actor),
    insights,
    portal: new ClientPortalService({ ...repos, insights }, actor),
    demo: new DemoDataService(
      {
        clients: repos.clients,
        settings: repos.settings,
        removeClient: (id) => clients.remove(id),
      },
      actor,
    ),
    requests: new AssetRequestService(
      { requests: repos.assetRequests, clients: repos.clients },
      actor,
    ),
    tasks: new TaskService(repos, actor),
    assets: new AssetVaultService(repos, actor),
    metrics: new MetricsService(repos, actor),
    users: new UserService(repos.users, actor),
    settings: new SettingsService(repos, actor),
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
