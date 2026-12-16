import 'server-only'

import { CLIENT_STATUSES, type ClientStatus } from '@/lib/constants/content'
import type { ClientDTO, PackageDTO, PageDTO } from '@/server/dto'

import { zOptionalEnum } from '../shared/fields'
import { listParams, param, staffContainer, type RawSearchParams } from '../shared/staff'

export interface ClientsTabDTO {
  list: PageDTO<ClientDTO>
  packages: PackageDTO[]
  status: ClientStatus | null
}

/** Data for the staff Clients tab. Lists every client; the switcher selection is not a filter here. */
export async function getClientsTab(raw: RawSearchParams): Promise<ClientsTabDTO> {
  const container = await staffContainer('/workspace/clients')
  const { search, page } = listParams(raw)
  const status = zOptionalEnum(CLIENT_STATUSES).parse(param(raw, 'status')) ?? null
  const [list, packages] = await Promise.all([
    container.clients.list({ search, page, status: status ?? undefined }),
    container.packages.list(),
  ])
  return { list, packages, status }
}
