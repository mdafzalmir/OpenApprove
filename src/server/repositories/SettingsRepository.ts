import 'server-only'

import type { Payload } from 'payload'

import { DEFAULT_AGENCY_NAME, DEFAULT_CLIENT_INSTRUCTIONS } from '@/lib/constants/app'
import type { AgencySettingsDTO } from '@/server/dto'

/**
 * White-label settings. Public data, so it needs only a Payload handle (no session),
 * which lets the login page and manifest use it.
 */
export class SettingsRepository {
  constructor(private readonly payload: Payload) {}

  /** Current settings with neutral defaults when the global was never saved. */
  async get(): Promise<AgencySettingsDTO> {
    const s = await this.payload.findGlobal({ slug: 'settings', depth: 0, overrideAccess: true })
    return {
      agencyName: s.agencyName?.trim() || DEFAULT_AGENCY_NAME,
      tagline: s.tagline ?? null,
      contactPhone: s.contactPhone ?? null,
      contactWhatsApp: s.contactWhatsApp ?? null,
      contactEmail: s.contactEmail ?? null,
      defaultInstructions: s.defaultInstructions?.trim() || DEFAULT_CLIENT_INSTRUCTIONS,
    }
  }
}
