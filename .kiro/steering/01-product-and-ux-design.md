# Product & UX Design Rules

The portal is the daily tool of one busy social media manager (staff) and their non-technical clients. Every screen must be usable in under 5 seconds by someone who has never seen it.

## Users

- **Staff**: works across many clients, mostly on desktop, sometimes on phone. Wants speed: fewest clicks, keyboard friendly, bulk visibility.
- **Client**: logs in after a WhatsApp message or call ("please check the portal"). Mostly on phone. Wants to see what needs approval, approve it, upload files, download documents. Nothing else.

## Zero-friction rules

1. **One primary action per screen.** It is visually dominant (mint or teal filled button). Secondary actions are ghost/outline buttons.
2. **One click for frequent actions**: Approve, Mark Scheduled, Mark Published, Copy Caption, Download, Sync Meta. No confirmation dialog for reversible actions. Confirm only destructive actions (delete).
3. **Smart defaults everywhere** (all values come from `src/lib/constants`):
   - Any new date/deadline input (`+ Add Content`, `+ Upload for Approval`, `+ Create Asset Request`, `+ Add Task`) pre-fills **Today + 2 days** in the app time zone (`Asia/Kolkata`), formatted `YYYY-MM-DD`, still editable.
   - Platforms default to `Instagram + Facebook`.
   - Content type defaults to the next deliverable the client's package still needs this cycle (fallback `Reel`).
   - Status defaults: `In review` for approval uploads, `Draft` for calendar items, `Planned` for seeded items.
   - Client instructions default: `"Please review the creative and approve or share edits."` (editable in Settings).
4. **Creating a client is one flow**: pick a package, see its deliverables preview immediately, submit once. The service creates the client, the client login (temporary password shown once with a copy button), and the 30-day seeded calendar.
5. **Never lose typing.** Long text inputs (captions, notes, feedback) auto-save drafts locally with a debounce.
6. **Empty states teach.** Every empty list shows one sentence of what goes here and the button that fills it.
7. **Status is always visible** as a colored pill with a text label (never color alone).
8. **Errors are human.** Say what happened and what to do next. No codes, no stack traces in the UI.
9. **Client view is a subset**, never a different app. Clients never see staff-only controls (disabled-but-visible is not allowed; hide them).
10. **No dead ends.** Every page has a way back and a next step.

## Navigation model

- Workspace tabs are routes: `/workspace/<tab>?client=<id>`.
- Staff tabs: Overview, Calendar, Approvals, Requests, Documents, Tasks, Performance.
- Client tabs: Approvals, Calendar, Uploads (asset requests), Documents, Performance, Tasks. Client landing tab is Approvals.
- Staff top bar has the **Client Switcher** (searchable). `All clients` is only valid on Overview; other tabs ask the user to pick a client with a one-tap list.
- Badges (in-app only, no email/push): Approvals = posts `In review` (client) or `Revision requested` (staff); Requests/Uploads = `Open` asset requests.

## White-label

- No agency or company name is hardcoded anywhere. Agency name, tagline, contact phone/WhatsApp, default instructions live in the `Settings` global and are editable in `/admin`.
- Packages (name, deliverable counts, service list) are editable in `/admin`. Between 1 and 5 packages may exist.

## Copy tone

Short, warm, plain English. "Approve" not "Submit approval". "Ask for changes" is the client label for `Revision requested`.
