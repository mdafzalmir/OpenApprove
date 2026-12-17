# Design: SMM Portal

## 1. Decisions (from the clarification round)

| #        | Topic             | Decision                                                                                                                                  |
| -------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1        | Versions          | Latest stable compatible with Payload: Next 16.5.x, Payload 3.96.x, React 19.3, Tailwind 4.3, TypeScript 6.0, zod 4                       |
| 2        | Package manager   | pnpm                                                                                                                                      |
| 3        | UI                | Tailwind v4 + shadcn/ui (Radix), customized to design tokens                                                                              |
| 4        | Forms             | Native `<form>` + Server Actions + `useActionState`, zod                                                                                  |
| 5        | Data access       | Payload Local API in repositories; Drizzle only for aggregates                                                                            |
| 6/7      | DB                | `DATABASE_URL` pooler :6543 `?pgbouncer=true` for runtime; `DATABASE_MIGRATE_URL` :5432 for migrations; committed migrations run on build |
| 8        | RLS               | Enabled with no public policies (blocks Supabase auto REST); isolation in app                                                             |
| 9        | Audit             | Payload hooks                                                                                                                             |
| 10       | Layers            | UI hooks → queries/actions (controllers) → services → repositories → modules                                                              |
| 11       | DI                | Hand-written container                                                                                                                    |
| 12       | Packages          | Editable `packages` collection, 1–5 records                                                                                               |
| 13/14    | Auth              | Payload auth, email + password, staff sets temp password                                                                                  |
| 16       | Session           | 30 days, sliding refresh                                                                                                                  |
| 17       | Tenancy           | Custom `client` scoping in access functions + repositories                                                                                |
| 18       | Users per client  | One                                                                                                                                       |
| 19       | Staff scope       | All staff see all clients                                                                                                                 |
| 20       | R2                | Public bucket, unguessable keys                                                                                                           |
| 21       | Collections       | `media` (images/video) + `documents`                                                                                                      |
| 22       | Max size          | 100 MB constant                                                                                                                           |
| 23       | Thumbnails        | None                                                                                                                                      |
| 24       | Abandoned uploads | Deleted immediately on cancel/failure                                                                                                     |
| 25       | Revisions         | Replace; old files deleted                                                                                                                |
| 26       | R2 setup          | Short guide only                                                                                                                          |
| 27       | Meta tokens       | Per-client token pasted in admin (OAuth later)                                                                                            |
| 28       | Token storage     | AES-256-GCM, client-bound AAD                                                                                                             |
| 29       | Post linking      | Not built                                                                                                                                 |
| 30       | Sync trigger      | Button only                                                                                                                               |
| 31       | Metrics           | Monthly records (manual entry or Meta sync), no cache layer                                                                               |
| 32       | Meta errors       | 3 retries with backoff, then show error                                                                                                   |
| 33       | Demo              | Mock Meta client when `DEMO_MODE=true`                                                                                                    |
| 34/35    | Rate limit        | In-memory sliding window, limits per steering 04                                                                                          |
| 36       | Double submit     | Client throttle + pending state only                                                                                                      |
| 37       | Time zone         | Constant `Asia/Kolkata`, plain +2 calendar days                                                                                           |
| 38       | Feedback          | `post-comments` collection, simple thread                                                                                                 |
| 39       | Deliverables      | Constant content types, counts editable per package                                                                                       |
| 40/41    | Seeding           | 30 days from start, evenly across weekdays, rotating types                                                                                |
| 42       | Notifications     | In-app badges only                                                                                                                        |
| 43       | Calendar          | Month grid desktop, agenda mobile, no DnD                                                                                                 |
| 44/45/46 | Routing           | `/workspace/<tab>?client=`, cookie remembers client and sidebar                                                                           |
| 47       | Motion            | CSS only                                                                                                                                  |
| 48/49    | Mobile nav        | Staff: Overview, Calendar, Approvals, Requests, More. Client: Approvals, Calendar, Uploads, Documents, More                               |
| 50       | Charts            | Recharts (shadcn chart)                                                                                                                   |
| 51/52    | Theme / i18n      | Light only, English, copy in one dictionary                                                                                               |
| 53       | Icons             | lucide-react + react-icons for brand logos                                                                                                |
| 54/55/56 | PWA               | Optional (env flag), hand-written SW, install card on 2nd visit, read-only offline                                                        |
| 57       | Seed              | Full demo, idempotent, `--reset`                                                                                                          |
| 58/59    | Docs / license    | Full docs set, MIT with `<Your Name>`                                                                                                     |
| 60       | Hosting           | Netlify                                                                                                                                   |
| 61       | Tests             | Vitest unit tests                                                                                                                         |
| 62       | Lint              | ESLint + Prettier                                                                                                                         |
| 63/64    | CI / hooks        | None                                                                                                                                      |
| 65       | Delivery          | 6 phases, review after phase 1                                                                                                            |

## 2. System overview

```mermaid
flowchart LR
  subgraph Browser
    UI[Next.js RSC + client components]
    SW[Service worker]
  end
  subgraph Netlify["Netlify (Next.js runtime)"]
    Proxy[proxy.ts]
    Pages[/workspace pages/]
    Actions[Server Actions]
    Routes[/portal-api route handlers/]
    Admin[/admin Payload/]
    Ctl[Controllers] --> Svc[Services] --> Repo[Repositories]
    Pages --> Ctl
    Actions --> Ctl
    Routes --> Ctl
    Repo --> PL[Payload Local API]
  end
  PL --> DB[(Supabase Postgres)]
  Repo -->|presign / head / delete| R2[(Cloudflare R2)]
  UI -->|PUT file via presigned URL| R2
  UI -->|GET public URL| R2
  Repo -->|read-only| Meta[Meta Graph API]
```

## 3. Folder structure

```
src/
  app/
    (frontend)/
      layout.tsx                 fonts, globals.css, Toaster, PWA register
      globals.css                Tailwind v4 theme + tokens + motion
      page.tsx                   redirect by role
      login/page.tsx             + login-form.tsx
      offline/page.tsx
      workspace/
        layout.tsx               AppShell (sidebar, top bar, bottom nav)
        overview/ calendar/ approvals/ requests/ documents/ tasks/ performance/
      portal-api/
        uploads/presign/route.ts
        session/refresh/route.ts
    (payload)/                   generated Payload admin + /api routes
    manifest.ts
  collections/                   Payload collection configs (Users, Clients, ...)
  globals/Settings.ts
  payload/
    access.ts                    isStaff, isStaffOrOwnClient, ...
    hooks/                       activity logger, media cleanup, token encryption
  payload.config.ts
  payload-types.ts               generated
  server/
    controllers/<domain>/        *.queries.ts, *.actions.ts, *.schemas.ts
    services/                    ClientOnboardingService, ApprovalWorkflowService, ...
    repositories/                UserRepository, ClientRepository, PostRepository, ...
    modules/                     context.ts, container.ts, payload.ts
    dto/                         serializable view models
    errors.ts
    action-result.ts
  lib/
    constants/                   app, content, uploads, rate-limits, statuses
    dates/                       ist.ts (+ test)
    calendar/                    make-default-calendar.ts (+ test)
    crypto/                      secret-box.ts (+ test)
    resilience/                  rate-limiter.ts, debounce.ts, throttle.ts, retry.ts (+ tests)
    env.ts
    utils.ts                     cn()
  hooks/                         use-debounced-value.ts, use-debounced-callback.ts, use-throttle.ts, use-uploader.ts
  components/
    ui/                          shadcn components
    shell/                       app-sidebar, bottom-nav, more-sheet, client-switcher, top-bar
    common/                      status-pill, empty-state, page-header, metric-card
  proxy.ts                       auth redirect + admin guard (Next 16 "proxy")
scripts/seed.ts
docs/...
```

## 4. Data model

All collections have `createdAt`/`updatedAt`. IDs are Postgres serial numbers (Payload default).

### users (auth)

| field           | type                       | notes                                                         |
| --------------- | -------------------------- | ------------------------------------------------------------- |
| email, password | auth                       | Payload built-in                                              |
| name            | text                       |                                                               |
| role            | select `staff` \| `client` | required, `saveToJWT`                                         |
| client          | relationship → clients     | required when role = client, **unique** (one user per client) |

Access: read self or staff; create/update/delete staff (users can update own name/password); `admin`: staff only.

### clients

| field                    | type                                | notes                                                                             |
| ------------------------ | ----------------------------------- | --------------------------------------------------------------------------------- |
| name                     | text                                | required                                                                          |
| business                 | text                                |                                                                                   |
| email, phone             | text                                | contact                                                                           |
| package                  | relationship → packages             | required                                                                          |
| status                   | select Active / Onboarding / Paused | default Onboarding                                                                |
| startDate                | date                                | default today                                                                     |
| notes                    | textarea                            | staff only (field read access)                                                    |
| metaPageId, metaIgUserId | text                                | staff only                                                                        |
| metaAccessToken          | text                                | write-only input; hook encrypts into `metaAccessTokenEncrypted` and clears itself |
| metaAccessTokenEncrypted | text                                | hidden, read access false                                                         |
| metaTokenHint            | text                                | read-only, `…abcd`                                                                |

`progress` from the brief is computed by `ClientService` (delivered ÷ planned in the current cycle) instead of stored, so it is never stale.

### packages

name (unique), description, sortOrder, `deliverables` group `{ reel, post, carousel, story }` numbers, `services` array of `{ label }`. Hooks enforce 1–5 records and block deleting a package in use.

### posts

client, title, date, type (`Reel|Post|Carousel|Story`), platforms (hasMany select `instagram|facebook`), status (7 values), caption (textarea), instructions (textarea), media (hasMany upload → media). Hooks: activity log on create/status change; `afterChange` deletes media removed from the post; `afterDelete` deletes all its media.

### post-comments

post, client (copied from post by hook), author (user), authorRole, body (max 2000). Client create allowed only on own posts; nobody updates; staff deletes.

### asset-requests

client, title, dueDate, instructions, status Open / Fulfilled, `uploads` **join** field → media.assetRequest (so clients never need update access to attach files).

### media (upload, R2 prefix `media`)

client, category `client_asset | approval_creative`, uploadedBy (user), uploadedByRole, assetRequest (optional). `filesRequiredOnCreate: false` so the workspace can create the record after the browser uploads directly to R2. Image/video mime types only.

### documents (upload, R2 prefix `documents`)

client, title, category `agency_document` (fixed), uploadedBy. Staff create only.

### tasks

client, title, dueDate, owner `agency | client`, status `To do | Done`, completedAt.

### activity-updates

client, actor (user), actorRole, action (enum), entityType, entityId, message. Created only by hooks (`overrideAccess`); read staff or own client; no create/update/delete via API.

### monthly-metrics

client, month (`YYYY-MM`), reach, views, engagement, publishedCount, profileVisits, source `manual | meta | demo`, syncedAt. Unique (client, month) enforced in a hook.

### settings (global)

agencyName (default "Your Agency"), tagline, contactPhone, contactWhatsApp, contactEmail, defaultInstructions.

## 5. Access matrix (Payload level)

| collection       | read                              | create                              | update                               | delete |
| ---------------- | --------------------------------- | ----------------------------------- | ------------------------------------ | ------ |
| users            | staff / self                      | staff                               | staff / self (no role/client change) | staff  |
| clients          | staff / own                       | staff                               | staff                                | staff  |
| packages         | logged in                         | staff                               | staff                                | staff  |
| posts            | staff / own                       | staff                               | staff                                | staff  |
| post-comments    | staff / own                       | staff / own post                    | none                                 | staff  |
| asset-requests   | staff / own                       | staff                               | staff                                | staff  |
| media            | staff / own                       | staff / own client (`client_asset`) | staff                                | staff  |
| documents        | staff / own                       | staff                               | staff                                | staff  |
| tasks            | staff / own                       | staff                               | staff                                | staff  |
| activity-updates | staff / own                       | none                                | none                                 | staff  |
| monthly-metrics  | staff / own                       | staff                               | staff                                | staff  |
| settings         | public read (name for login page) | –                                   | staff                                | –      |

"own" = `{ client: { equals: user.client } }`. Client-side workflows that need writes (approve, ask for changes, fulfil request, toggle own task) run through services, which validate the transition and tenant, then write via repository with `overrideAccess: true`.

## 6. Layer contracts

```ts
// src/server/modules/context.ts
type Role = 'staff' | 'client'
interface RequestContext {
  payload: Payload
  user: User            // Payload user doc
  role: Role
  clientId: number | null   // client users: their client; staff: null
}
getRequestContext(): Promise<RequestContext | null>   // React cache()
requireSession(): Promise<RequestContext>             // redirects to /login
requireStaff(): Promise<RequestContext>               // throws ForbiddenError

// src/server/action-result.ts
type ActionResult<T> = { ok: true; data: T } | { ok: false; error: { code: ErrorCode; message: string; fieldErrors?: Record<string, string[]> } }

// repository scoping helper
scopeWhere(ctx, where, requestedClientId?): Where
  // client role → forces client = ctx.clientId (ignores requested id)
  // staff → applies requestedClientId if given
assertInScope(ctx, doc.client)  // throws NotFoundError (not Forbidden, to avoid leaking existence)
```

Container (`src/server/modules/container.ts`):

```ts
export function createContainer(ctx: RequestContext) {
  const repos = { users: new UserRepository(ctx), clients: new ClientRepository(ctx), ... }
  return {
    repos,
    clientOnboarding: new ClientOnboardingService(repos),
    approvals: new ApprovalWorkflowService(repos),
    assets: new AssetVaultService(repos, storage),
    calendar: new CalendarSeedingService(repos),
    meta: new MetaSyncService(repos, metaClientFactory),
    ...
  }
}
```

## 7. Key flows

### 7.1 Login

`loginAction(prev, formData)` → zod (email, password) → rate limit `login:<ip>:<email>` → `AuthService.login` → `UserRepository.login` (Payload `login` helper from `@payloadcms/next/auth`, which sets the cookie) → redirect by role. Unknown errors → generic message.

### 7.2 Proxy

`src/proxy.ts` matches `/admin/:path*` and `/workspace/:path*`.

- No `payload-token` cookie on `/workspace` → redirect `/login?next=`.
- On `/admin` (except login/assets): decode JWT payload (base64, unverified) and if `role === 'client'` redirect `/workspace`. Real enforcement: `Users.access.admin`.
- Workspace pages also verify the session server-side via `requireSession()`.

### 7.3 Client onboarding

`createClientAction` → zod → `requireStaff` → `ClientOnboardingService.onboard(input)`:

1. Ensure email not used (`UserRepository.findByEmail`) → `ConflictError`.
2. `ClientRepository.create`.
3. Generate temp password (`crypto.randomBytes`, 12 chars, readable alphabet) → `UserRepository.createClientUser`.
4. Load package deliverables → `makeDefaultCalendar` → `PostRepository.createMany`.
5. If step 3 or 4 fails → delete created records (compensation; Supabase pooler + serverless makes long transactions risky).
   Returns `{ clientId, loginEmail, tempPassword }` shown once.

### 7.4 Direct upload

```mermaid
sequenceDiagram
  participant B as Browser (useUploader)
  participant P as /portal-api/uploads/presign
  participant R2
  participant A as finalizeUpload action
  B->>P: {target, clientId, fileName, size, type, assetRequestId?}
  P->>P: session, rate limit, zod (size<=100MB, mime allow-list), scope
  P-->>B: {url, key, expiresIn}
  B->>R2: PUT file (Content-Type, Content-Length signed), XHR progress
  alt PUT ok
    B->>A: {key, ...}
    A->>R2: HeadObject (size/type/prefix check)
    A-->>B: media/document DTO
  else PUT failed / cancelled / finalize failed
    B->>A: abortUpload(key)  → DeleteObject (prefix must match tenant)
  end
```

Key format: `<collection>/<clientId>/<yyyymmdd>-<random12>-<slug>.<ext>`. Payload doc stores `filename = <yyyymmdd>-<random12>-<slug>.<ext>`, `prefix = <collection>/<clientId>`; the storage plugin deletes `prefix/filename` on delete. `/admin` uploads use the plugin's own `clientUploads: true` flow.

### 7.5 Approval

`approvePostAction({ postId })` / `requestChangesAction({ postId, comment })` → rate limit `feedback:<userId>` → `ApprovalWorkflowService`:

- load post in scope → allowed transitions table:
  - client: `In review → Approved`, `In review → Revision requested` (comment required)
  - staff: any → any
- update status (+ create comment) → hooks log activity.

### 7.6 Default calendar

```
makeDefaultCalendar({ clientId, startDate, deliverables, days = 30 })
  slots = weekdays in [startDate, startDate + days)
  items = interleave(types in order Reel, Post, Carousel, Story by count)   // round-robin while counts remain
  offset = hash(clientId) % max(1, floor(slots.length / items.length))   // deterministic per client
  item i → slots[(offset + floor(i * slots.length / items.length)) % slots.length]
  title = `${type} ${n} of ${countOfType}`
```

### 7.7 Meta sync (phase 5)

`syncMetaAction({ clientId })` → staff → rate limit `metaSync:<clientId>` → `MetaSyncService.syncMonth(clientId, month)`:

- `ClientRepository.getMetaCredentials` (decrypts) → `MetaClient` (live, or mock if `DEMO_MODE` and no token, else `ValidationError` "Add a Meta token first").
- Live client fetches IG user insights (`reach`, `views`, `profile_views`, `total_interactions`) and FB page insights for the month, plus media/post counts; each metric fetched independently so one deprecated metric does not break the sync. Exact metric names are verified against the Graph API version in `META_GRAPH_VERSION` during phase 5.
- `MonthlyMetricsRepository.upsert` with `source: 'meta'`.

## 8. Dates

- Stored as Payload `date` (timestamptz). Day-only values are written as **00:00 in Asia/Kolkata** (`istDateToISO('2026-12-17')` → `2026-12-16T18:30:00.000Z`), matching what the Payload admin date picker produces for an IST browser.
- Always read/format with `isoToIstDate()` / `formatIst()`; never use the server's local zone.
- `defaultDate()` = `addDays(todayIst(), 2)`.

## 9. Resilience utilities

- `SlidingWindowRateLimiter` (in-memory, `Map<key, number[]>` timestamps, pruned on access and by a periodic sweep with `unref()`), returns `{ allowed, remaining, retryAfterMs }`.
- `debounce(fn, ms)` / `throttle(fn, ms)` pure (leading-edge throttle; trailing calls dropped).
- `retry(fn, { attempts: 3, baseMs: 400, shouldRetry })` with full jitter.
- Hooks wrap them with stable refs and cleanup on unmount.

## 10. UI composition

- `AppShell` (server) reads `sidebar_state` and `smm_client` cookies, session, badge counts, client list (staff) and Settings, then renders `SidebarProvider` + `AppSidebar` (>= 900px), `TopBar` (title, client switcher, user menu), `<main>` with page transition, `BottomNav` + `MoreSheet` (< 900px).
- Nav definitions live in `src/lib/constants/navigation.ts` (per role, with mobile primary/secondary groups).
- shadcn `sidebar` is reused with `--sidebar-width: 245px`, `--sidebar-width-icon: 76px`, mobile breakpoint changed to 900px; on mobile the sidebar is not rendered (bottom bar instead).

## 11. Environment variables

```
DATABASE_URL                 Supabase transaction pooler :6543 ?pgbouncer=true
DATABASE_MIGRATE_URL         Supabase session/direct :5432 (migrations, seed)
PAYLOAD_SECRET               32+ random chars
NEXT_PUBLIC_SITE_URL         https://your-site.netlify.app
ENCRYPTION_KEY               32 bytes base64 (openssl rand -base64 32)
R2_ACCOUNT_ID / R2_BUCKET / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY / R2_PUBLIC_URL
META_GRAPH_VERSION           v27.0
DEMO_MODE                    true|false
NEXT_PUBLIC_ENABLE_PWA       true|false
```

R2 is optional in development: when `R2_BUCKET` is unset, Payload falls back to local disk and the workspace upload buttons explain that storage is not configured.

## 12. Deployment (Netlify)

`netlify.toml`: build `pnpm run ci` (= `payload migrate` using `DATABASE_MIGRATE_URL`, then `next build`), Node 24 LTS, `@netlify/plugin-nextjs` auto-detected. Supabase: RLS on all Payload tables via a migration step documented in `docs/deployment-netlify.md`.

## 13. Testing

Vitest (node environment) for: `lib/dates`, `lib/calendar`, `lib/crypto`, `lib/resilience`, services with in-memory fake repositories (`ClientOnboardingService`, `ApprovalWorkflowService`, `AssetVaultService` key/scope checks). No DB required to run tests.
