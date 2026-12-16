# User handbook

How staff and clients use SMM Portal day to day. For installing it, see the [README](../README.md).

## Where things are

Everything happens in the workspace (`/workspace`). Staff never need the Payload admin panel (`/admin`); it stays available as a fallback for developers.

| Staff tab | What you do there |
|---|---|
| Overview | Agency totals (All clients) or one client's month: views, reach, engagement, what is waiting, package progress, next 7 days |
| Clients | Add, edit and delete clients. Change package, status, Meta details. Create a login or reset its password |
| Calendar | Month grid and day view of a client's content. Click a day to add content; click an item to open its page |
| Approvals | Creatives waiting on the client and ones they asked to change. With "All clients" selected, each client shows how many need you |
| Files | **From the client**: asset requests and what they uploaded. **Share to client**: documents they can download |
| Tasks | To-dos for you or the client |
| Performance | 12-month charts and the monthly numbers (add or edit a month) |
| Settings | Agency details, packages, activity log |

Quick adds and edits open in a pop-up. A post opens on its own page (from Calendar or Approvals) with its creatives, details and comments. Deleting always asks first.

**Creatives** can be uploaded (up to 100 MB) or pasted as a link: Google Drive, YouTube (unlisted is fine), Instagram, Facebook, Vimeo, Loom, or a direct image or video link. Known links play right on the page, for you and for the client in Approvals; anything else shows an Open button. For Drive, set sharing to "Anyone with the link".

Hover a sidebar item and press **+** to open its "add" pop-up from anywhere. The client switcher also has **Add client**.

| | Staff | Client |
|---|---|---|
| Sees | All clients | Only their own business |
| Approve / ask for changes | Yes | Yes, on posts waiting for them |
| Upload files | Yes | Yes, but can never edit or delete a file |
| Download documents | Yes | Yes |
| Clients, packages, settings | Yes | No |

## First-time setup (staff, about 5 minutes)

`pnpm quickstart` starts the portal with three demo clients so every tab has something to look at. When you are ready for real clients, open **Settings** and press **Remove demo data**: the demo clients and all their posts, files, tasks and numbers are deleted, your agency details and packages stay, and the demo data is never added again. The demo staff login is kept so you can still sign in; give it a new password.

1. **Settings → Agency**: agency name, tagline, WhatsApp number and the default note clients see on approvals.
2. **Settings → Packages**: keep 1 to 5 packages, each with Reels, Posts, Carousels and Stories per 30-day cycle and the included services.
3. **Clients → Add client**: pick a package (its deliverables show right away), fill in name, login email and start date. One click creates the client, their login and a 30-day calendar. Copy the login details from the pop-up and send them on WhatsApp. The password is shown only once; use **Reset password** in the client's pop-up if it is lost.

## Daily use: staff

1. Log in. You land on **Overview**.
2. Use the **client switcher** at the top to pick a client, or "All clients" for agency-wide totals. Your choice is remembered.
3. Move between tabs in the sidebar (desktop) or the bottom bar (phone). On a phone, Files, Tasks, Performance and Settings are under **More**. Clicking the tab you are already on does nothing.
4. Collapse the sidebar with the button at its bottom, or `Ctrl/Cmd + B`. It stays collapsed next time.
5. Badges show what needs you: **Approvals** counts posts where the client asked for changes. **Files** counts open asset requests.
6. To send a creative for approval: **Approvals → Upload for approval**, fill in title, date and type, then add the file or link on the page that opens. Or open any calendar item and press **Send for approval**.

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

In **Clients** → open the client → **Meta (Facebook & Instagram)**:

- Paste the Page ID, Instagram User ID and Page access token, then save. How to get them: [meta-graph-api.md](meta-graph-api.md).
- The token is encrypted and never shown again. Only its last 4 characters appear under "Saved token".
- To replace it, paste a new one. To remove it, tick "Remove the saved token" and save.

Automatic syncing arrives in Phase 5. Until then, type monthly numbers in **Performance → Add month**.
