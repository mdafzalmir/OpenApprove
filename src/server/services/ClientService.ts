import type { ClientDTO, PageDTO } from '@/server/dto'
import type { Actor } from '@/server/modules/context'
import type { ActivityRepository } from '@/server/repositories/ActivityRepository'
import type { AssetRequestRepository } from '@/server/repositories/AssetRequestRepository'
import type {
  ClientListQuery,
  ClientRepository,
  ClientWriteInput,
} from '@/server/repositories/ClientRepository'
import type { DocumentRepository } from '@/server/repositories/DocumentRepository'
import type { MediaRepository } from '@/server/repositories/MediaRepository'
import type { MonthlyMetricsRepository } from '@/server/repositories/MonthlyMetricsRepository'
import type { PackageRepository } from '@/server/repositories/PackageRepository'
import type { PostCommentRepository } from '@/server/repositories/PostCommentRepository'
import type { PostRepository } from '@/server/repositories/PostRepository'
import type { TaskRepository } from '@/server/repositories/TaskRepository'
import type { UserRepository } from '@/server/repositories/UserRepository'

import { assertStaff } from './guards'

type DeleteByClient = { deleteByClient(clientId: number): Promise<void> }

export interface ClientPorts {
  clients: Pick<ClientRepository, 'list' | 'get' | 'update' | 'delete'>
  packages: Pick<PackageRepository, 'get'>
  users: Pick<UserRepository, 'loginsForClients'> & DeleteByClient
  comments: Pick<PostCommentRepository, 'deleteByClient'>
  posts: Pick<PostRepository, 'deleteByClient'>
  media: Pick<MediaRepository, 'deleteByClient'>
  documents: Pick<DocumentRepository, 'deleteByClient'>
  assetRequests: Pick<AssetRequestRepository, 'deleteByClient'>
  tasks: Pick<TaskRepository, 'deleteByClient'>
  metrics: Pick<MonthlyMetricsRepository, 'deleteByClient'>
  activity: Pick<ActivityRepository, 'deleteByClient'>
}

/** Client records for staff: list with login info, edit, and full removal. */
export class ClientService {
  constructor(
    private readonly ports: ClientPorts,
    private readonly actor: Actor,
  ) {}

  async list(query: ClientListQuery): Promise<PageDTO<ClientDTO>> {
    assertStaff(this.actor)
    const page = await this.ports.clients.list(query)
    const logins = await this.ports.users.loginsForClients(page.items.map((c) => c.id))
    return { ...page, items: page.items.map((c) => ({ ...c, login: logins.get(c.id) ?? null })) }
  }

  /**
   * Saves client details. A typed Meta token replaces the saved one (encrypted by the collection hook).
   * @throws NotFoundError when the client or package does not exist
   */
  async update(id: number, input: ClientWriteInput): Promise<void> {
    assertStaff(this.actor)
    await this.ports.packages.get(input.packageId)
    await this.ports.clients.update(id, input)
  }

  /**
   * Deletes a client and everything that belongs to it: posts (and their creatives), comments,
   * files, requests, tasks, metrics, activity and the client login. Files are removed from storage.
   * Order matters: children first, because the database forbids orphaned rows.
   */
  async remove(id: number): Promise<void> {
    assertStaff(this.actor)
    await this.ports.clients.get(id)
    const p = this.ports
    await p.comments.deleteByClient(id)
    await p.posts.deleteByClient(id)
    await p.media.deleteByClient(id)
    await p.documents.deleteByClient(id)
    await p.assetRequests.deleteByClient(id)
    await p.tasks.deleteByClient(id)
    await p.metrics.deleteByClient(id)
    await p.users.deleteByClient(id)
    await p.activity.deleteByClient(id)
    await p.clients.delete(id)
  }
}
