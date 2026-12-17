# Requirements: SMM Portal (Social Media Management & Client Approval Portal)

## Introduction

SMM Portal is an open-source, white-label web app (installable PWA) for a social media manager ("staff") and their clients. Staff plan content per client, upload creatives for approval, request assets, share documents, track tasks and record performance. Clients log in, approve or ask for changes, upload requested files and download documents.

Out of scope for v1: email or push notifications, OAuth "Connect Facebook", linking portal posts to Meta posts, revision history of creatives, thumbnails, drag-and-drop calendar, dark mode, i18n, CI, git hooks.

## Glossary

- **Staff**: user with role `staff`. Full access.
- **Client user**: user with role `client`, linked to exactly one Client. Each Client has at most one client user.
- **Package**: an editable plan (1 to 5 exist) with monthly deliverable counts per content type.
- **Content type**: constant list `Reel`, `Post`, `Carousel`, `Story`.
- **Cycle**: the 30-day window starting at the client's start date (repeating every 30 days).
- **App time zone**: `Asia/Kolkata` (constant).
- **Default date**: today in the app time zone + 2 days, `YYYY-MM-DD`.

---

## R1. Authentication and sessions

**User story:** As a user, I want to log in once on my phone and stay logged in, so checking the portal is quick.

1. WHEN a user submits a valid email and password on `/login` THEN the system SHALL set an HTTP-only session cookie and redirect staff to `/workspace/overview` and client users to `/workspace/approvals`.
2. WHEN login fails THEN the system SHALL show "Email or password is incorrect" without revealing which one.
3. IF more than 5 login attempts are made for the same IP + email within 15 minutes THEN the system SHALL reject further attempts with a "Too many attempts, try again in N minutes" message.
4. The session SHALL last 30 days and be refreshed at most once per 24 hours while the app is in use.
5. WHEN a client user requests any `/admin` route THEN the system SHALL redirect them to `/workspace`, and the Payload admin SHALL deny access even if the redirect is bypassed.
6. WHEN an unauthenticated user requests `/workspace/*` THEN the system SHALL redirect to `/login?next=<path>`.
7. WHEN a user clicks Log out THEN the system SHALL clear the session cookie and redirect to `/login`.

## R2. Tenant isolation and RBAC

1. A client user SHALL only read data whose `client` equals their own client, through every channel (workspace, REST `/api`, GraphQL).
2. A client user SHALL NOT update or delete any Media or Document, and SHALL NOT create Documents.
3. A client user SHALL NOT create, update or delete Posts, Asset Requests, Packages, Settings, Users or Clients, except through the whitelisted workflows in R6, R7 and R9.
4. Staff SHALL have full access to all clients.
5. Meta access tokens SHALL never be readable through any API, admin screen or workspace page after being saved.

## R3. White-label settings

1. The system SHALL provide an editable `Settings` global with agency name, tagline, contact phone/WhatsApp, contact email and default client instructions.
2. No real company or agency name SHALL be hardcoded; defaults are neutral ("Your Agency").
3. The agency name SHALL appear in the sidebar, login screen, PWA manifest name and page titles.

## R4. Packages

1. The system SHALL provide a `Packages` collection with name, description, sort order, monthly counts for each content type (0–60 each) and a list of included services.
2. The system SHALL allow between 1 and 5 packages; creating a 6th or deleting the last one SHALL fail with a clear message.
3. IF a package is assigned to any client THEN deleting it SHALL fail with a clear message.
4. The seeder SHALL create three default packages: Foundation (2 Reels, 4 Posts, 2 Carousels, 0 Stories), Elevate (4, 5, 3, 8), Scale (8, 8, 4, 12).

## R5. Clients and onboarding

**User story:** As staff, I want to add a client in one step, so they are ready to log in with a calendar already planned.

1. The `New client` form SHALL collect name, business, email, phone, package, status (default `Onboarding`), start date (default today), notes.
2. WHEN staff selects a package THEN the form SHALL immediately preview its deliverables and services.
3. WHEN staff submits THEN the system SHALL, in one action: create the Client, create its client user with a generated temporary password, and generate the 30-day default calendar (R8). The temporary password SHALL be shown once with a copy button.
4. IF the email already belongs to a user THEN the system SHALL reject with a clear message and create nothing.
5. Staff SHALL be able to edit every client field in the workspace or `/admin`, including Meta Page ID, Instagram User ID and Meta access token (write-only).
6. Client status SHALL be one of `Active`, `Onboarding`, `Paused`.

## R6. Posts, calendar and approvals

**User story:** As staff, I want to upload a creative for approval with everything pre-filled, so I only pick the file and press send.

1. Post status SHALL be one of `Planned`, `Draft`, `In review`, `Approved`, `Revision requested`, `Scheduled`, `Published`.
2. `+ Add Content` SHALL pre-fill date = default date, platforms = Instagram + Facebook, type = next needed deliverable for the current cycle (fallback `Reel`), status = `Draft`.
3. `+ Upload for Approval` SHALL pre-fill the same and status = `In review`, instructions = Settings default.
4. The calendar SHALL show a month grid on screens >= 900px and an agenda list below 900px, with prev/next month and today controls.
5. Staff SHALL be able to change a post's status with one click from the calendar or post card (Mark Scheduled, Mark Published).
6. WHEN a client user clicks Approve on a post `In review` THEN status SHALL become `Approved`.
7. WHEN a client user clicks Ask for changes THEN they SHALL enter a comment (required) and status SHALL become `Revision requested`.
8. A client user SHALL NOT change status from any other state.
9. Staff and client SHALL be able to add comments on a post; comments show in a collapsible thread, oldest first.
10. WHEN staff replaces a post's media THEN the removed media files SHALL be deleted from storage (no revision history).
11. Copy Caption SHALL copy the caption text to the clipboard with one click and confirm with a toast.
12. Approve, Ask for changes and status quick-actions SHALL be throttled on the client (1.5 s) and rate limited on the server (10/min/user).

## R7. Asset requests

1. Staff SHALL create asset requests with title, due date (default date), instructions; status `Open`.
2. A client user SHALL upload one or more files to an open request; each file becomes Media with category `client_asset` linked to the request.
3. A client user SHALL be able to mark their request as done, which sets status to `Fulfilled`; staff can reopen it.
4. Staff SHALL be able to download any uploaded asset with one click.

## R8. Default calendar generator

1. `makeDefaultCalendar(input)` SHALL be a pure, deterministic function: the same client id, start date and deliverable counts always produce the same items.
2. It SHALL spread items across weekdays (Mon–Fri) in the 30 days starting at the start date, as evenly as possible, rotating content types (Reel, Post, Carousel, Story).
3. IF there are more items than weekdays THEN multiple items MAY share a day.
4. Each generated item SHALL have status `Planned`, platforms Instagram + Facebook and a readable title such as `Reel 1 of 4`.

## R9. Tasks and activity

1. Staff SHALL create tasks with title, due date (default date), owner (`agency` or `client`), status `To do` / `Done`.
2. A client user SHALL be able to toggle tasks whose owner is `client`; other tasks are read-only for them.
3. The system SHALL record an activity entry for: client created, post created, post status changed, comment added, media uploaded, document uploaded, asset request created/fulfilled, task completed, metrics updated. This includes changes made in `/admin`.
4. Overview SHALL show the latest activity in a collapsible list.

## R10. Uploads (Cloudflare R2)

1. Files SHALL upload directly from the browser to R2 using a presigned PUT URL; file bytes SHALL NOT pass through the app server.
2. The maximum file size SHALL be 100 MB, defined in one constant.
3. Allowed types: Media = images and videos; Documents = PDF, Word, Excel, PowerPoint, CSV, plain text, images.
4. WHEN an upload is cancelled or the finalize step fails THEN the uploaded object SHALL be deleted immediately.
5. WHEN a Media or Document record is deleted THEN its R2 object SHALL be deleted.
6. Presign requests SHALL be rate limited (30/min/user) and require a valid session; a client user can only upload into their own client folder.
7. Upload progress SHALL be shown per file with a progress bar.

## R11. Documents

1. Staff SHALL upload documents (contracts, reports, strategy) to a client; client users can view and download them.
2. Client users SHALL NOT upload, rename or delete documents.

## R12. Performance

1. Staff SHALL enter monthly metrics per client: month (`YYYY-MM`), reach, views, engagement, published count, profile visits.
2. IF a client has Meta credentials THEN a `Sync Meta now` button SHALL fetch the current month's metrics from the Meta Graph API and save them with source `meta`.
3. Sync SHALL be rate limited to once per 5 minutes per client and retried up to 3 times on transient errors.
4. IF `DEMO_MODE=true` and a client has no token THEN sync SHALL use deterministic mock data.
5. The Performance tab SHALL show the latest month's numbers as metric cards and a trend chart of the last 6 months.
6. Client users SHALL see their own performance read-only.

## R13. Workspace navigation and UI

1. Desktop (>= 900px): collapsible teal sidebar (245px ↔ 76px), state persisted in a cookie and rendered on the server without flash.
2. Mobile (< 900px): fixed bottom bar with 4 tabs + More; More opens a slide-up sheet. Staff bar: Overview, Calendar, Approvals, Requests, More (Documents, Tasks, Performance). Client bar: Approvals, Calendar, Uploads, Documents, More (Performance, Tasks).
3. Staff SHALL have a searchable client switcher; selection is stored in the URL (`?client=`) and remembered in a cookie.
4. Badges SHALL show counts of items needing attention (R13 of steering 01).
5. All animations SHALL be CSS-only and disabled under `prefers-reduced-motion`.

## R14. PWA (optional, enabled by default)

1. The app SHALL be installable (manifest, icons, iOS meta tags, safe-area support) when `NEXT_PUBLIC_ENABLE_PWA` is not `false`.
2. A service worker SHALL cache the app shell and static assets, and keep the last viewed workspace pages available read-only offline with an "You're offline" banner; actions are disabled offline.
3. The service worker SHALL never cache `/api`, `/portal-api`, `/admin` or R2 upload requests, and SHALL clear cached pages on logout.
4. An install card SHALL appear on the second visit, dismissible, with iOS instructions on Safari.

## R15. Open-source quality

1. MIT license (holder placeholder), README, docs folder, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, issue/PR templates.
2. `pnpm seed` SHALL create demo data idempotently; `--reset` wipes demo data first.
3. Vitest unit tests SHALL cover date helpers, calendar generator, rate limiter, debounce/throttle, crypto and core services.
4. Deployable to Netlify free tier with Supabase and R2; documented step by step.
