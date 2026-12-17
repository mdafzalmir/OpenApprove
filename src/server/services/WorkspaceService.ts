import type { PostStatus } from '@/lib/constants/content'
import { todayYmd } from '@/lib/dates'
import { resolveSelectedClientId } from '@/lib/workspace/selection'
import type {
  AgencySettingsDTO,
  BadgeCountsDTO,
  ClientOptionDTO,
  PackageOptionDTO,
  SessionDTO,
  ShellDTO,
  WorkspaceViewDTO,
} from '@/server/dto'
import type { Actor } from '@/server/modules/context'

/** Data the workspace needs (implemented by repositories). */
export interface WorkspacePorts {
  settings: { get(): Promise<AgencySettingsDTO> }
  clients: { listOptions(): Promise<ClientOptionDTO[]> }
  packages: { listOptions(): Promise<PackageOptionDTO[]> }
  posts: { countByStatusPerClient(status: PostStatus): Promise<Map<number, number>> }
  assetRequests: { countOpenPerClient(): Promise<Map<number, number>> }
}

/** Badge rule per role (steering 01): what "needs attention" means for each side. */
const APPROVAL_BADGE_STATUS: Record<Actor['role'], PostStatus> = {
  staff: 'Revision requested',
  client: 'In review',
}

/** Builds the app chrome (agency name, client switcher, badges) and resolves the selected client. */
export class WorkspaceService {
  constructor(
    private readonly ports: WorkspacePorts,
    private readonly actor: Actor,
  ) {}

  /**
   * Shell data that does not depend on the URL, so it can live in the workspace layout.
   * Badges are returned per client; the UI picks the selected one.
   */
  async getShell(session: SessionDTO, rememberedClient: string | null): Promise<ShellDTO> {
    const isStaff = this.actor.role === 'staff'
    const [settings, clients, approvals, requests, packages] = await Promise.all([
      this.ports.settings.get(),
      this.ports.clients.listOptions(),
      this.ports.posts.countByStatusPerClient(APPROVAL_BADGE_STATUS[this.actor.role]),
      this.ports.assetRequests.countOpenPerClient(),
      // Only staff can add clients, so only staff need the package list.
      isStaff ? this.ports.packages.listOptions() : Promise.resolve([]),
    ])

    const byClient: Record<number, BadgeCountsDTO> = {}
    const all: BadgeCountsDTO = { approvals: 0, requests: 0 }
    for (const client of clients) {
      const counts = {
        approvals: approvals.get(client.id) ?? 0,
        requests: requests.get(client.id) ?? 0,
      }
      byClient[client.id] = counts
      all.approvals += counts.approvals
      all.requests += counts.requests
    }

    return {
      settings,
      session,
      clients,
      rememberedClient: isStaff ? rememberedClient : null,
      badges: { all, byClient },
      packages,
      today: todayYmd(),
    }
  }

  /** The selection a tab page should render. Client users always get their own client. */
  async getView(
    session: SessionDTO,
    requestedClient: string | null,
    rememberedClient: string | null,
  ): Promise<WorkspaceViewDTO> {
    const clients = await this.ports.clients.listOptions()
    if (this.actor.role === 'client') {
      const own = clients.find((c) => c.id === this.actor.clientId) ?? null
      return { session, clients, selectedClient: own }
    }
    const id = resolveSelectedClientId(
      clients.map((c) => c.id),
      requestedClient,
      rememberedClient,
    )
    return { session, clients, selectedClient: clients.find((c) => c.id === id) ?? null }
  }
}
