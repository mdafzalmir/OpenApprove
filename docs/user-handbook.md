# User handbook

How staff and clients use SMM Portal day to day. For installing it, see the [README](../README.md).

## Two places, two roles

| Place | URL | Who | Use it for |
|---|---|---|---|
| Workspace | `/workspace` | Staff and clients | Daily work: calendar, approvals, uploads, documents, tasks, performance |
| Admin panel | `/admin` | Staff only | Setting things up and editing any record |

| | Staff (social media manager) | Client |
|---|---|---|
| Sees | All clients | Only their own business |
| Admin panel | Yes | No (sent back to the workspace) |
| Approve / ask for changes | Yes | Yes, on posts waiting for them |
| Upload files | Yes | Yes, but can never edit or delete a file |
| Download documents | Yes | Yes |
| Packages, settings, users | Yes | No |

## First-time setup (staff, about 5 minutes)

Do these once in `/admin`:

1. **Agency settings** (System → Agency settings). Set your agency name, tagline, WhatsApp number and the default note clients see on approvals. The name appears on the login page and in the sidebar.
2. **Packages** (Clients → Packages). Keep 1 to 5 packages. For each, set how many Reels, Posts, Carousels and Stories are delivered per 30-day cycle, and list the included services.
3. **Clients** (Clients → Clients → Create). Fill in name, package, status and start date. The Meta section is optional.
4. **Client login** (Access → Users → Create). Enter the client's email, a temporary password, role **Client**, and pick their client. Each client has exactly one login. Send the email and password to them on WhatsApp.

> From Phase 2, steps 3 and 4 become one "New client" button in the workspace that also plans the first 30 days.

## Daily use: staff

1. Log in. You land on **Overview**.
2. Use the **client switcher** at the top to pick a client, or "All clients" for agency-wide totals. Your choice is remembered.
3. Move between tabs in the sidebar (desktop) or the bottom bar (phone). On a phone, Documents, Tasks and Performance are under **More**.
4. Collapse the sidebar with the button at its bottom, or `Ctrl/Cmd + B`. It stays collapsed next time.
5. Badges show what needs you: **Approvals** counts posts where the client asked for changes. **Requests** counts open asset requests.

Until Phase 3, add and edit posts in `/admin` → Content → Posts.

## Daily use: client

1. Open the link you were sent and log in with your email and password. You stay logged in for 30 days.
2. You land on **Approvals**. The badge shows how many posts need your answer.
3. **Uploads** lists files the agency needs from you (Phase 4).
4. **Documents** holds contracts and reports to download (Phase 4).
5. On a phone, **More** has Performance, Tasks and Log out.

## Smart defaults

| Where | Default |
|---|---|
| Any new date or deadline | Today + 2 days (India time, `Asia/Kolkata`) |
| Platforms | Instagram + Facebook |
| New calendar item status | Draft |
| Note to client on approvals | "Please review the creative and approve or share edits." |
| New client status | Onboarding |
| Max upload size | 100 MB |

All defaults live in `src/lib/constants/`. For example, change `UPLOAD_MAX_BYTES` in `src/lib/constants/uploads.ts`.

## Saving a client's Meta token

In `/admin` → Clients → pick a client → **Meta (Facebook & Instagram)**:

- Paste the Page ID, Instagram User ID and Page access token, then save. How to get them: [meta-graph-api.md](meta-graph-api.md).
- The token is encrypted and never shown again. Only its last 4 characters appear under "Saved token".
- To replace it, paste a new one. To remove it, tick "Remove saved token" and save.

Automatic syncing arrives in Phase 5. Until then, type monthly numbers in `/admin` → Clients → Monthly metrics.
