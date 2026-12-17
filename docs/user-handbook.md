# User handbook

How staff and clients use SMM Portal day to day. For installing it, see the [README](../README.md).

## Where things are

Everything happens in the workspace (`/workspace`). Staff never need the Payload admin panel (`/admin`); it stays available as a fallback for developers.

| Staff tab   | What you do there                                                                                                               |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Overview    | Agency totals (All clients) or one client's month: views, reach, engagement, what is waiting, package progress, next 7 days     |
| Clients     | Add, edit and delete clients. Change package, status, Meta details. Create a login or reset its password                        |
| Calendar    | Month grid and day view of a client's content. Click a day to add content; click an item to open its page                       |
| Approvals   | Creatives waiting on the client and ones they asked to change. With "All clients" selected, each client shows how many need you |
| Files       | **From the client**: asset requests and what they uploaded. **Share to client**: documents they can download                    |
| Tasks       | To-dos for you or the client                                                                                                    |
| Performance | 12-month charts and the monthly numbers (add or edit a month)                                                                   |
| Settings    | Agency details, packages, activity log                                                                                          |

Quick adds and edits open in a pop-up. A post opens on its own page (from Calendar or Approvals) with its creatives, details and comments. Deleting always asks first.

**Creatives** can be uploaded (up to 100 MB) or pasted as a link: Google Drive, YouTube (unlisted is fine), Instagram, Facebook, Vimeo, Loom, or a direct image or video link. Known links play right on the page, for you and for the client in Approvals; anything else shows an Open button. For Drive, set sharing to "Anyone with the link".

Hover a sidebar item and press **+** to open its "add" pop-up from anywhere. The client switcher also has **Add client**.

|                             | Staff       | Client                                   |
| --------------------------- | ----------- | ---------------------------------------- |
| Sees                        | All clients | Only their own business                  |
| Approve / ask for changes   | Yes         | Yes, on posts waiting for them           |
| Upload files                | Yes         | Yes, but can never edit or delete a file |
| Download documents          | Yes         | Yes                                      |
| Clients, packages, settings | Yes         | No                                       |

## First-time setup

### 1. Create your staff account (2 minutes)

**New installation (no demo data):**
1. Visit `/setup` in your browser
2. Fill in: name, email, password (minimum 8 characters)
3. Click **Create account**
4. You're automatically logged in as staff

**With demo data:**
1. Log in as `staff@example.com` / `demo-staff-2026`
2. Open **Settings → Remove demo data** when ready
3. The demo staff login is kept-change its email/password in **Settings**

### 2. Configure agency details (3 minutes)

1. **Settings → Agency:**
   - Agency name and tagline
   - WhatsApp number for client support
   - Default approval instructions for clients

2. **Settings → Packages:**
   - Keep 1–5 packages
   - Set Reels, Posts, Carousels, Stories per 30-day cycle
   - List included services

### 3. Add your first client (1 minute)

**Clients → Add client:**
1. Pick a package (deliverables preview appears)
2. Fill: business name, login email, start date
3. Click **Add client**
4. Copy the temporary password (shown once)
5. Send login details via WhatsApp

The client's 30-day calendar is auto-generated. Their password is temporary-they'll set their own on first login.

## Daily workflow: staff

1. **Log in** → land on Overview
2. **Pick a client** (top switcher) or view "All clients"
3. **Navigate:** sidebar (desktop) or bottom bar (mobile)
   - Mobile: Files, Tasks, Performance, Settings under **More**
4. **Badges show pending work:**
   - Approvals: posts needing changes
   - Files: open asset requests
5. **Send for approval:**
   - **Approvals → Upload for approval** OR
   - Open calendar item → **Send for approval**
6. **Keyboard:** `Ctrl/Cmd + B` toggles sidebar

## Daily workflow: client

1. **First login:**
   - Yellow bar prompts **Set my password**
   - Enter new password twice → saves and signs out other devices
   - Forgot password? Use **Forgot your password?** on login-sends WhatsApp message to staff

2. **Dashboard (Overview):**
   - Pending approvals (badge count)
   - Upcoming posts
   - Latest performance metrics

3. **Approve content:**
   - **Approvals** tab → review posts
   - Click **Approve** or **Ask for changes**
   - Add comments for revision requests

4. **Upload files:**
   - **Uploads** tab → open requests
   - Some allow multiple files, others one

5. **Access documents:**
   - **Documents** tab → contracts, reports
   - Download as needed

6. **Mobile navigation:**
   - Bottom bar: Approvals, Calendar, Uploads, Overview
   - **More**: Documents, Performance, Tasks, Log out

## Smart defaults

All configurable in `src/lib/constants/`:

| Setting                  | Default                                                  | Constant file       |
| ------------------------ | -------------------------------------------------------- | ------------------- |
| New date/deadline        | Today + 2 days (`Asia/Kolkata`)                          | `dates.ts`          |
| Platforms                | Instagram + Facebook                                     | `content.ts`        |
| Calendar item status     | Draft                                                    | `content.ts`        |
| Approval note to client  | "Please review the creative and approve or share edits." | Settings (editable) |
| Client status            | Onboarding                                               | `content.ts`        |
| Max upload size          | 100 MB                                                   | `uploads.ts`        |
| Min password length      | 8 characters                                             | `manage.ts`         |
| Session duration         | 30 days                                                  | `app.ts`            |

## Saving a client's Meta token

**Clients → [select client] → Meta (Facebook & Instagram):**

1. Paste: Page ID, Instagram User ID, Page access token
2. Click **Save**
3. Token is encrypted-only last 4 digits visible as "Saved token"
4. **To replace:** Paste new token
5. **To remove:** Check "Remove the saved token" → Save

Get token details: [meta-graph-api.md](meta-graph-api.md)

Currently add monthly metrics manually in **Performance → Add month**. Auto-sync coming in Phase 5.
