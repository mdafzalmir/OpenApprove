/**
 * Demo seeder: `pnpm seed` (also run by `pnpm prestart`).
 *
 * Creates agency settings, the default packages, one staff login and three demo clients (one
 * per package), each with a client login, a 30-day calendar in mixed statuses (so Calendar,
 * Approvals and Overview have something to show), comments, asset requests, tasks and six
 * months of numbers. Shared documents are added only when R2 is configured.
 *
 * Safe to run repeatedly: existing records are left alone, and settings you edited are kept.
 * Once staff press "Remove demo data" in Settings, demo clients are never added again.
 * `pnpm seed --reset` wipes the demo clients first and seeds them fresh.
 */
import { getPayload, type Payload, type Where } from 'payload'

import config from '../src/payload.config'
import { DEFAULT_AGENCY_NAME, DEFAULT_CLIENT_INSTRUCTIONS } from '../src/lib/constants/app'
import { addMonths } from '../src/lib/calendar/month-grid'
import { makeDefaultCalendar } from '../src/lib/calendar/make-default-calendar'
import {
  DEFAULT_PACKAGES,
  DEFAULT_PLATFORMS,
  type ContentType,
  type PostStatus,
} from '../src/lib/constants/content'
import {
  DEMO_AGENCY_NAME,
  DEMO_CLIENT_EMAILS,
  DEMO_CLIENTS,
  DEMO_CREATIVE_LINKS,
  DEMO_PASSWORDS,
  DEMO_STAFF,
} from '../src/lib/constants/demo'
import { addDays, monthKey, todayYmd, ymdToIso } from '../src/lib/dates'
import { isR2Configured } from '../src/lib/env'
import type { User } from '../src/payload-types'

const RESET = process.argv.includes('--reset')
/** The demo calendar starts this many days ago, so it has past, current and future items. */
const CALENDAR_LEAD_DAYS = 12

const CAPTIONS: Record<ContentType, string> = {
  Reel: 'Behind the scenes of our busiest morning. Which one would you order first? ☕',
  Post: 'Fresh this week: something new on the counter. Drop by and say hi!',
  Carousel: 'Swipe through 5 things you did not know about us →',
  Story: 'Poll: sweet or savoury today?',
}

/** Status of a demo item from its date, so every board column has something in it. */
function demoStatus(date: string, today: string, upcomingIndex: number): PostStatus {
  if (date < addDays(today, -2)) return 'Published'
  if (date < today) return 'Scheduled'
  if (date <= addDays(today, 6))
    return (
      (['In review', 'Approved', 'Revision requested', 'In review'] as const)[upcomingIndex % 4] ??
      'In review'
    )
  return upcomingIndex % 2 === 0 ? 'Planned' : 'Draft'
}

const byClient = (clientId: number): Where => ({ client: { equals: clientId } })

/** Deletes a client with everything that belongs to it (children first: foreign keys). */
async function wipeClient(payload: Payload, clientId: number) {
  for (const collection of [
    'post-comments',
    'posts',
    'media',
    'documents',
    'asset-requests',
    'tasks',
    'monthly-metrics',
    'users',
    'activity-updates',
  ] as const) {
    await payload.delete({ collection, where: byClient(clientId) })
  }
  await payload.delete({ collection: 'clients', id: clientId })
}

async function main() {
  const payload = await getPayload({ config })
  const log = (msg: string) => payload.logger.info(`[seed] ${msg}`)
  const today = todayYmd()

  // --- Settings: only fill in a fresh install; never overwrite what staff edited. ---
  const settings = await payload.findGlobal({ slug: 'settings' })
  if (!settings.agencyName || settings.agencyName === DEFAULT_AGENCY_NAME) {
    await payload.updateGlobal({
      slug: 'settings',
      data: {
        agencyName: DEMO_AGENCY_NAME,
        tagline: 'Client approval portal',
        contactWhatsApp: '910000000000',
        defaultInstructions: settings.defaultInstructions || DEFAULT_CLIENT_INSTRUCTIONS,
      },
    })
    log(`settings saved (agency name: ${DEMO_AGENCY_NAME})`)
  }

  // --- Packages: every install needs 1 to 5; keep any that exist. ---
  const packages = new Map<
    string,
    { id: number; deliverables: (typeof DEFAULT_PACKAGES)[number]['deliverables'] }
  >()
  for (const [index, pkg] of DEFAULT_PACKAGES.entries()) {
    const existing = await payload.find({
      collection: 'packages',
      where: { name: { equals: pkg.name } },
      limit: 1,
    })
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
    packages.set(pkg.name, { id: doc.id, deliverables: pkg.deliverables })
  }
  log(`packages ready: ${[...packages.keys()].join(', ')}`)

  if (RESET) {
    const demo = await payload.find({
      collection: 'clients',
      where: { email: { in: [...DEMO_CLIENT_EMAILS] } },
      pagination: false,
      depth: 0,
    })
    for (const c of demo.docs) await wipeClient(payload, c.id)
    await payload.updateGlobal({ slug: 'settings', data: { demoDataRemoved: false } })
    log(`--reset: removed ${demo.docs.length} demo client(s)`)
  } else if ((await payload.findGlobal({ slug: 'settings' })).demoDataRemoved) {
    log(
      'demo data was removed in Settings, so it is not added again (use --reset to bring it back).',
    )
    process.exit(0)
  }

  const ensureUser = async (data: {
    email: string
    name: string
    role: 'staff' | 'client'
    client?: number
  }): Promise<User> => {
    const existing = await payload.find({
      collection: 'users',
      where: { email: { equals: data.email } },
      limit: 1,
      depth: 0,
    })
    if (existing.docs[0]) return existing.docs[0]
    return payload.create({
      collection: 'users',
      data: { ...data, password: DEMO_PASSWORDS[data.role] },
    })
  }
  const staff = await ensureUser({ email: DEMO_STAFF.email, name: DEMO_STAFF.name, role: 'staff' })

  for (const [clientIndex, c] of DEMO_CLIENTS.entries()) {
    const pkg = packages.get(c.pkg)
    if (!pkg) continue
    const startDate = addDays(today, -CALENDAR_LEAD_DAYS)
    const existing = await payload.find({
      collection: 'clients',
      where: { email: { equals: c.email } },
      limit: 1,
      depth: 0,
    })
    const client =
      existing.docs[0] ??
      (await payload.create({
        collection: 'clients',
        data: {
          name: c.name,
          business: c.business,
          email: c.email,
          package: pkg.id,
          status: c.status,
          startDate: ymdToIso(startDate),
        },
      }))
    const clientUser = await ensureUser({
      email: c.email,
      name: c.name,
      role: 'client',
      client: client.id,
    })

    const { totalDocs: postCount } = await payload.count({
      collection: 'posts',
      where: byClient(client.id),
    })
    if (postCount > 0) {
      log(`${c.name}: already has content, left as is`)
      continue
    }

    // --- Calendar with every status, creatives as links (no storage needed). ---
    let upcoming = 0
    let reviewPostId: number | null = null
    const items = makeDefaultCalendar({
      clientId: client.id,
      startDate,
      deliverables: pkg.deliverables,
    })
    for (const item of items) {
      const status = demoStatus(item.date, today, item.date >= today ? upcoming++ : 0)
      const withCreative = status !== 'Planned' && status !== 'Draft'
      const post = await payload.create({
        collection: 'posts',
        user: staff,
        data: {
          client: client.id,
          title: `${item.type} · ${c.business}`,
          date: ymdToIso(item.date),
          type: item.type,
          platforms: [...DEFAULT_PLATFORMS],
          status,
          caption: status === 'Planned' ? null : CAPTIONS[item.type],
          instructions: DEFAULT_CLIENT_INSTRUCTIONS,
          creativeLinks: withCreative
            ? [{ ...DEMO_CREATIVE_LINKS[(clientIndex + upcoming) % DEMO_CREATIVE_LINKS.length]! }]
            : [],
        },
      })
      if (status === 'Revision requested') {
        await payload.create({
          collection: 'post-comments',
          user: clientUser,
          data: {
            post: post.id,
            body: 'Looks great! Can we use a brighter first frame and our new logo?',
          },
        })
      }
      if (status === 'In review' && reviewPostId === null) reviewPostId = post.id
    }
    if (reviewPostId !== null) {
      await payload.create({
        collection: 'post-comments',
        user: staff,
        data: {
          post: reviewPostId,
          body: 'Here is the first cut. Happy to tweak the music if you prefer something calmer.',
        },
      })
    }

    // --- Files we need from the client, and to-dos. ---
    await payload.create({
      collection: 'asset-requests',
      user: staff,
      data: {
        client: client.id,
        title: 'Photos of the new menu items',
        dueDate: ymdToIso(addDays(today, 4)),
        status: 'Open',
        allowMultiple: true,
        instructions: 'Daylight, plain background, 5 to 10 photos.',
      },
    })
    await payload.create({
      collection: 'asset-requests',
      user: staff,
      data: {
        client: client.id,
        title: 'Logo in high resolution',
        dueDate: ymdToIso(addDays(today, -5)),
        status: 'Fulfilled',
        allowMultiple: false,
      },
    })
    for (const task of [
      { title: "Plan next month's content shoot", owner: 'agency', status: 'To do', due: 5 },
      { title: 'Share the festive offer details', owner: 'client', status: 'To do', due: 2 },
      { title: 'Connect Meta Business access', owner: 'agency', status: 'Done', due: -3 },
    ] as const) {
      await payload.create({
        collection: 'tasks',
        user: staff,
        data: {
          client: client.id,
          title: task.title,
          owner: task.owner,
          status: task.status,
          dueDate: ymdToIso(addDays(today, task.due)),
        },
      })
    }

    // --- Six months of numbers with steady growth (deterministic, per client). ---
    const base = [4200, 7800, 12500][clientIndex] ?? 5000
    for (let i = 0; i < 6; i++) {
      const month = addMonths(monthKey(today), i - 5)
      const growth = 1 + i * 0.09 + ((clientIndex + i) % 3) * 0.03
      await payload.create({
        collection: 'monthly-metrics',
        user: staff,
        data: {
          client: client.id,
          month,
          reach: Math.round(base * growth),
          views: Math.round(base * 2.4 * growth),
          engagement: Math.round(base * 0.11 * growth),
          profileVisits: Math.round(base * 0.06 * growth),
          publishedCount: Math.round(
            (pkg.deliverables.reel + pkg.deliverables.post + pkg.deliverables.carousel) * 0.9,
          ),
          source: 'manual',
        },
      })
    }

    // --- Shared documents need file storage; skip them without R2 (steering 05). ---
    if (isR2Configured()) {
      const csv =
        'Date,Type,Title\n' + items.map((i) => `${i.date},${i.type},${i.title}`).join('\n')
      await payload.create({
        collection: 'documents',
        user: staff,
        data: { client: client.id, title: 'Content plan (this cycle)' },
        file: {
          data: Buffer.from(csv),
          mimetype: 'text/csv',
          name: 'content-plan.csv',
          size: Buffer.byteLength(csv),
        },
      })
    }

    log(`${c.name}: ${items.length} posts, 2 requests, 3 tasks, 6 months of numbers`)
  }

  log('done. Demo logins:')
  log(`  staff   ${DEMO_STAFF.email} / ${DEMO_PASSWORDS.staff}`)
  for (const c of DEMO_CLIENTS) log(`  client  ${c.email} / ${DEMO_PASSWORDS.client}`)
  if (!isR2Configured())
    log('R2 is not configured, so no shared documents were added (see docs/cloudflare-r2.md).')
  process.exit(0)
}

// Top-level await: `payload run` exits as soon as the import resolves.
try {
  await main()
} catch (error) {
  console.error(error)
  process.exit(1)
}
