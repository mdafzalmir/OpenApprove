# Implementation Plan: SMM Portal

Each phase ends in a working, type-checked, linted state. Review checkpoint after Phase 1.

## Phase 1: Foundation and auth

- [ ] 1.1 Scaffold Next.js 16 + Payload 3 (App Router, TS strict, pnpm), Tailwind v4, shadcn/ui, ESLint + Prettier, Vitest. _R15_
- [ ] 1.2 Constants (`src/lib/constants`), env validation (`src/lib/env.ts`), `cn()` util. _R10.2, R15_
- [ ] 1.3 Date helpers (IST, default date) with tests. _R6.2, R8_
- [ ] 1.4 Crypto secret box (AES-256-GCM, AAD) with tests. _R2.5_
- [ ] 1.5 Resilience: rate limiter, debounce, throttle, retry with tests; client hooks `useDebouncedValue`, `useDebouncedCallback`, `useThrottle`. _R1.3, R6.12_
- [ ] 1.6 `makeDefaultCalendar` pure generator with tests. _R8_
- [ ] 1.7 Payload config: Postgres adapter (pooler + migrate URL), R2 storage plugin (`clientUploads`), lexical editor, all collections + Settings global, access functions, hooks (activity log, media cleanup, token encryption, package limits, one user per client). _R2, R3, R4, R9.3, R10.5_
- [ ] 1.8 Server core: `errors.ts`, `action-result.ts`, `modules/payload.ts`, `modules/context.ts`, `modules/container.ts`, scoping helpers. _R2_
- [ ] 1.9 Auth domain: `UserRepository`, `AuthService`, `auth.actions.ts` (login, logout), `auth.queries.ts`, session refresh route. _R1_
- [ ] 1.10 `proxy.ts` (workspace auth redirect, client `/admin` redirect). _R1.5, R1.6_
- [ ] 1.11 Design system: tokens, fonts, motion, reduced-motion in `globals.css`; shadcn components; `StatusPill`, `EmptyState`, `PageHeader`. _R13.5_
- [ ] 1.12 Login page (agency name from Settings). _R1, R3.3_
- [ ] 1.13 Workspace shell: collapsible sidebar (cookie), top bar with client switcher (URL + cookie), user menu, bottom nav + More sheet, placeholder tab pages with empty states. _R13_
- [ ] 1.14 `.env.example`, `LICENSE`, README skeleton, `netlify.toml`. _R15_
- [ ] 1.15 Verify: typecheck, lint, tests, build. **Checkpoint: user review.**

## Phase 2: Clients, packages and seeding

- [ ] 2.1 `PackageRepository`, `ClientRepository` (incl. `getMetaCredentials`), `ClientService` (progress per cycle). _R4, R5_
- [ ] 2.2 `ClientOnboardingService` + `CalendarSeedingService` with compensation; tests with fake repos. _R5.3, R5.4, R8_
- [ ] 2.3 New client dialog (package preview, one-click create, temp password copy), client edit sheet. _R5_
- [ ] 2.4 Overview tab: agency totals (All clients) and per-client view (progress bar, deliverables, upcoming, activity accordion). _R9.4_
- [ ] 2.5 `scripts/seed.ts` (`pnpm seed`, `--reset`). _R15.2_

## Phase 3: Posts, calendar and approvals

- [ ] 3.1 `PostRepository`, `PostCommentRepository`, `ApprovalWorkflowService` (+ tests). _R6_
- [ ] 3.2 Calendar tab: month grid (desktop), agenda (mobile), status quick-actions. _R6.4, R6.5_
- [ ] 3.3 Add Content / Upload for Approval dialogs with smart pre-fill (next needed type). _R6.2, R6.3_
- [ ] 3.4 Approvals tab: cards with media preview, Approve / Ask for changes (throttled), comments thread (collapsible), Copy Caption. _R6.6–R6.11_
- [ ] 3.5 Badge counts in shell. _R13.4_

## Phase 4: Uploads, asset requests, documents, tasks

- [ ] 4.1 `StorageGateway` (R2 S3 client: presign, head, delete), `AssetVaultService` (+ tests for key/scope). _R10_
- [ ] 4.2 `/portal-api/uploads/presign`, `finalizeUpload`, `abortUpload`; `useUploader` hook with XHR progress + cancel. _R10.1–R10.7_
- [ ] 4.3 Requests/Uploads tab (create request, client upload, mark done, download). _R7_
- [ ] 4.4 Documents tab. _R11_
- [ ] 4.5 Tasks tab (owner-based toggle). _R9.1, R9.2_
- [ ] 4.6 Media replacement in approval upload deletes old files. _R6.10_

## Phase 5: Performance and Meta

- [ ] 5.1 `MonthlyMetricsRepository`, manual entry form. _R12.1_
- [ ] 5.2 `MetaClient` (live Graph API + mock), `MetaSyncService`, Sync button (throttled + rate limited). _R12.2–R12.4_
- [ ] 5.3 Performance tab: metric cards + 6-month Recharts trend. _R12.5, R12.6_

## Phase 6: PWA, polish, docs

- [ ] 6.1 `manifest.ts`, icons, iOS meta, `public/sw.js`, register component, offline page, install card, cache clear on logout. _R14_
- [ ] 6.2 Motion and accessibility pass, skeleton loaders. _R13.5_
- [ ] 6.3 README complete, `docs/*`, ADRs, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, templates. _R15.1_
- [ ] 6.4 Final verification: typecheck, lint, tests, build.
