import type { ClientStatus, Role } from '@/lib/constants/content'

import type { PackageOptionDTO } from './manage'

export * from './insights'
export * from './manage'
export * from './portal'

/** Serializable view models returned by controller queries (steering 03, rule 3). */

export interface SessionDTO {
  userId: number
  name: string
  email: string
  role: Role
  clientId: number | null
  /** Logged in with a temporary password: the workspace asks them to set their own. */
  mustChangePassword: boolean
}

export interface ClientOptionDTO {
  id: number
  name: string
  business: string | null
  status: ClientStatus
}

export interface AgencySettingsDTO {
  agencyName: string
  tagline: string | null
  contactPhone: string | null
  contactWhatsApp: string | null
  contactEmail: string | null
  defaultInstructions: string
}

export interface BadgeCountsDTO {
  /** Staff: posts with changes requested. Client: posts waiting for approval. */
  approvals: number
  /** Open asset requests. */
  requests: number
}

export interface ShellDTO {
  settings: AgencySettingsDTO
  session: SessionDTO
  /** Every client the user can see (client users: just their own). */
  clients: ClientOptionDTO[]
  /** Raw value of the remembered-client cookie (staff), resolved on both server and client. */
  rememberedClient: string | null
  /** Packages for the "Add client" dialog. Empty for client users. */
  packages: PackageOptionDTO[]
  /** Today in the app time zone (`YYYY-MM-DD`), so client components never read the clock in render. */
  today: string
  badges: {
    /** Totals across all visible clients. */
    all: BadgeCountsDTO
    /** Per client id. Missing ids mean zero. */
    byClient: Record<number, BadgeCountsDTO>
  }
}

/** What a workspace tab page needs to know about the current selection. */
export interface WorkspaceViewDTO {
  session: SessionDTO
  clients: ClientOptionDTO[]
  /** Null means "All clients" (staff only). */
  selectedClient: ClientOptionDTO | null
}
