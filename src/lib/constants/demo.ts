/**
 * Demo data created by `pnpm seed` (and `pnpm quickstart`). The seeder and the
 * "Remove demo data" button in Settings both use this list, so they always agree on
 * what counts as demo data. Only seed data uses "Demo Agency" (steering 05).
 */

export const DEMO_AGENCY_NAME = 'Demo Agency'

export const DEMO_PASSWORDS = { staff: 'demo-staff-2026', client: 'demo-client-2026' } as const

export const DEMO_STAFF = { email: 'staff@example.com', name: 'Sam (Staff)' } as const

export const DEMO_CLIENTS = [
  {
    name: 'Acme Cafe',
    business: 'Specialty coffee',
    email: 'client.acme@example.com',
    pkg: 'Foundation',
    status: 'Active',
  },
  {
    name: 'Bloom Studio',
    business: 'Florist',
    email: 'client.bloom@example.com',
    pkg: 'Elevate',
    status: 'Active',
  },
  {
    name: 'Northwind Fitness',
    business: 'Gym',
    email: 'client.northwind@example.com',
    pkg: 'Scale',
    status: 'Onboarding',
  },
] as const

export const DEMO_CLIENT_EMAILS: readonly string[] = DEMO_CLIENTS.map((c) => c.email)

/** Public sample videos used as demo creatives (no upload or storage needed). */
export const DEMO_CREATIVE_LINKS = [
  { url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', label: 'Reel cut (YouTube)' },
  { url: 'https://vimeo.com/1084537', label: 'Draft edit (Vimeo)' },
] as const
