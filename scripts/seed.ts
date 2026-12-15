/**
 * Demo seeder: `pnpm seed`
 *
 * Phase 1 scope: agency settings, the default packages, one staff login and three demo
 * clients (one per package) each with a client login. Safe to run repeatedly: existing
 * records (matched by email or name) are left alone. Phase 2 adds calendars, approvals,
 * requests, tasks, metrics and `--reset`.
 */
import { getPayload } from 'payload'

import config from '../src/payload.config'
import { DEFAULT_PACKAGES } from '../src/lib/constants/content'
import { todayYmd, ymdToIso } from '../src/lib/dates'

const DEMO_PASSWORD = {
  staff: 'demo-staff-2026',
  client: 'demo-client-2026',
}

const DEMO_CLIENTS = [
  { name: 'Acme Cafe', business: 'Specialty coffee', email: 'client.acme@example.com', pkg: 'Foundation', status: 'Active' },
  { name: 'Bloom Studio', business: 'Florist', email: 'client.bloom@example.com', pkg: 'Elevate', status: 'Active' },
  { name: 'Northwind Fitness', business: 'Gym', email: 'client.northwind@example.com', pkg: 'Scale', status: 'Onboarding' },
] as const

async function main() {
  const payload = await getPayload({ config })
  const log = (msg: string) => payload.logger.info(`[seed] ${msg}`)

  await payload.updateGlobal({
    slug: 'settings',
    data: { agencyName: 'Demo Agency', tagline: 'Client approval portal', contactWhatsApp: '910000000000' },
  })
  log('settings saved (agency name: Demo Agency)')

  const packageIds = new Map<string, number>()
  for (const [index, pkg] of DEFAULT_PACKAGES.entries()) {
    const existing = await payload.find({ collection: 'packages', where: { name: { equals: pkg.name } }, limit: 1 })
    const doc =
      existing.docs[0] ??
      (await payload.create({
        collection: 'packages',
        data: {
          name: pkg.name,
          description: pkg.description,
          sortOrder: index,
          deliverables: pkg.deliverables,
          services: pkg.services.map((label) => ({ label })),
        },
      }))
    packageIds.set(pkg.name, doc.id)
  }
  log(`packages ready: ${[...packageIds.keys()].join(', ')}`)

  const ensureUser = async (data: { email: string; name: string; role: 'staff' | 'client'; client?: number }) => {
    const existing = await payload.find({ collection: 'users', where: { email: { equals: data.email } }, limit: 1 })
    if (existing.docs[0]) return existing.docs[0]
    return payload.create({
      collection: 'users',
      data: { ...data, password: DEMO_PASSWORD[data.role] },
    })
  }

  await ensureUser({ email: 'staff@example.com', name: 'Sam (Staff)', role: 'staff' })

  for (const c of DEMO_CLIENTS) {
    const existing = await payload.find({ collection: 'clients', where: { name: { equals: c.name } }, limit: 1 })
    const client =
      existing.docs[0] ??
      (await payload.create({
        collection: 'clients',
        data: {
          name: c.name,
          business: c.business,
          email: c.email,
          package: packageIds.get(c.pkg)!,
          status: c.status,
          startDate: ymdToIso(todayYmd()),
        },
      }))
    await ensureUser({ email: c.email, name: c.name, role: 'client', client: client.id })
  }

  log('done. Demo logins:')
  log(`  staff   staff@example.com / ${DEMO_PASSWORD.staff}`)
  for (const c of DEMO_CLIENTS) log(`  client  ${c.email} / ${DEMO_PASSWORD.client}`)
  process.exit(0)
}

// Top-level await: `payload run` exits as soon as the import resolves.
try {
  await main()
} catch (error) {
  console.error(error)
  process.exit(1)
}
