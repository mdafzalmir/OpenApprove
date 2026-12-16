import 'server-only'

import type { ActivityDTO, AgencySettingsDTO, PackageDTO, PageDTO } from '@/server/dto'

import type { DemoDataStatusDTO } from '@/server/services/DemoDataService'

import { listParams, staffContainer, type RawSearchParams } from '../shared/staff'

export interface SettingsTabDTO {
  settings: AgencySettingsDTO
  packages: PackageDTO[]
  /** Activity across all clients, newest first (search with `q`, page with `page`). */
  activity: PageDTO<ActivityDTO>
  /** Demo clients still present (shows the Remove demo data card). */
  demo: DemoDataStatusDTO
}

/** Staff Settings tab: agency details, packages and the activity log. */
export async function getSettingsTab(raw: RawSearchParams): Promise<SettingsTabDTO> {
  const container = await staffContainer('/workspace/settings')
  const { search, page } = listParams(raw)
  const [settings, packages, activity, demo] = await Promise.all([
    container.settings.get(),
    container.packages.list(),
    container.settings.activity({ search, page }),
    container.demo.status(),
  ])
  return { settings, packages, activity, demo }
}
