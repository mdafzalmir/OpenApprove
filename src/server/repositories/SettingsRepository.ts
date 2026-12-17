import 'server-only'

import type { Payload } from 'payload'

import { DEFAULT_AGENCY_NAME, DEFAULT_CLIENT_INSTRUCTIONS } from '@/lib/constants/app'
import type { AgencySettingsDTO } from '@/server/dto'

import { guardPayload } from './payload-errors'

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

  /** True once staff removed the demo data (the seeder then never adds it back). */
  async isDemoDataRemoved(): Promise<boolean> {
    const s = await this.payload.findGlobal({ slug: 'settings', depth: 0, overrideAccess: true })
    return s.demoDataRemoved === true
  }

  /** Remembers that the demo data was removed. Callers must check the actor is staff. */
  async markDemoDataRemoved(): Promise<void> {
    await guardPayload(() =>
      this.payload.updateGlobal({
        slug: 'settings',
        data: { demoDataRemoved: true },
        overrideAccess: true,
      }),
    )
  }

  /** Saves the settings. Callers must check the actor is staff (SettingsService does). */
  async update(input: AgencySettingsDTO): Promise<void> {
    await guardPayload(() =>
      this.payload.updateGlobal({
        slug: 'settings',
        data: {
          agencyName: input.agencyName,
          tagline: input.tagline,
          contactPhone: input.contactPhone,
          contactWhatsApp: input.contactWhatsApp,
          contactEmail: input.contactEmail,
          defaultInstructions: input.defaultInstructions,
        },
        overrideAccess: true,
      }),
    )
  }
}
