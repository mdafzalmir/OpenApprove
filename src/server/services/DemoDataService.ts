import { DEMO_CLIENT_EMAILS } from '@/lib/constants/demo'
import type { Actor } from '@/server/modules/context'
import type { ClientRepository } from '@/server/repositories/ClientRepository'

import { assertStaff } from './guards'

export interface DemoDataStatusDTO {
  /** Demo clients still in the database. Empty means there is nothing to remove. */
  clients: Array<{ id: number; name: string }>
}

export interface DemoDataPorts {
  clients: Pick<ClientRepository, 'findByEmails'>
  settings: { markDemoDataRemoved(): Promise<void> }
  /** Deletes a client with everything that belongs to it (ClientService.remove). */
  removeClient(clientId: number): Promise<void>
}

/**
 * The sample clients created by the seeder. Staff can remove them once, from Settings;
 * after that the seeder never adds them again and the button disappears.
 */
export class DemoDataService {
  constructor(
    private readonly ports: DemoDataPorts,
    private readonly actor: Actor,
  ) {}

  async status(): Promise<DemoDataStatusDTO> {
    assertStaff(this.actor)
    return { clients: await this.ports.clients.findByEmails(DEMO_CLIENT_EMAILS) }
  }

  /**
   * Deletes every demo client with its posts, files, requests, tasks, metrics, activity and
   * login, then remembers the removal. Real clients are never touched (matched by demo email).
   * @returns how many clients were removed
   */
  async remove(): Promise<number> {
    assertStaff(this.actor)
    const demo = await this.ports.clients.findByEmails(DEMO_CLIENT_EMAILS)
    for (const client of demo) await this.ports.removeClient(client.id)
    await this.ports.settings.markDemoDataRemoved()
    return demo.length
  }
}
