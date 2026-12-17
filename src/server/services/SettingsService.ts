import type { AgencySettingsDTO, ActivityDTO, PageDTO } from '@/server/dto'
import type { Actor } from '@/server/modules/context'
import type { ActivityRepository } from '@/server/repositories/ActivityRepository'

import { assertStaff } from './guards'

/** Agency-wide settings (white-label) and the activity log. */
export class SettingsService {
  constructor(
    private readonly ports: {
      settings: {
        get(): Promise<AgencySettingsDTO>
        update(input: AgencySettingsDTO): Promise<void>
      }
      activity: Pick<ActivityRepository, 'list'>
    },
    private readonly actor: Actor,
  ) {}

  get(): Promise<AgencySettingsDTO> {
    assertStaff(this.actor)
    return this.ports.settings.get()
  }

  update(input: AgencySettingsDTO): Promise<void> {
    assertStaff(this.actor)
    return this.ports.settings.update(input)
  }

  activity(query: {
    clientId?: number | null
    search?: string
    page?: number
  }): Promise<PageDTO<ActivityDTO>> {
    assertStaff(this.actor)
    return this.ports.activity.list(query)
  }
}
