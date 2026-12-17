# User Onboarding Flow

Complete journey from installation to daily use.

---

## Installation to First Login

### 1. Database & Environment (5 min)

```bash
git clone <repo-url> smm-portal
cd smm-portal
pnpm install
```

**Configure database:** [database-setup.md](database-setup.md)
- Supabase (cloud, free) OR Local PostgreSQL
- Add connection strings to `.env`

**Initialize:**
```bash
pnpm prestart  # Creates .env secrets, runs migrations, adds demo data
pnpm dev       # Start at http://localhost:3000
```

### 2. First Staff Account

**Route:** `/setup` (auto-redirect from `/login` when no users exist)

**Form fields:**
- Name (optional, max 120 chars)
- Email (required, validated)
- Password (min 8 chars)
- Confirm password

**Behavior:**
- First account is **always staff** (no role selection)
- `mustChangePassword` = `false` (never required to change)
- Auto-login after creation
- Redirect to `/workspace/overview`

**Demo data alternative:**
- Login: `staff@example.com` / `demo-staff-2026`
- Remove demo data in **Settings** when ready
- Keep the demo staff login (change email/password)

---

## Staff Setup Journey

### Step 1: Configure Agency (3 min)

**Settings → Agency:**
- Agency name (shown in login/workspace)
- Tagline (marketing copy)
- WhatsApp number (client support)
- Default approval instructions

**Settings → Packages:**
- Create 1–5 packages
- Set deliverable counts: Reels, Posts, Carousels, Stories
- List included services (comma-separated)

### Step 2: Add First Client (1 min)

**Clients → Add client:**

**Form:**
1. Package (dropdown) → deliverables preview appears
2. Business name
3. Login email
4. Start date (defaults: today + 2 days)

**What happens:**
- Client record created (`status: 'onboarding'`)
- 30-day calendar auto-generated (mixed statuses)
- Client user account created (`role: 'client'`)
- Temporary password generated (16 chars, shown once)

**After creation:**
- Copy password from success dialog
- Send via WhatsApp: email + temporary password
- Password expires on first login (client must set their own)

### Step 3: Optional Enhancements

**File storage (required for uploads):**
- [Cloudflare R2 setup](cloudflare-r2.md)
- 5 env vars: `R2_ACCOUNT_ID`, `R2_BUCKET`, keys, `R2_PUBLIC_URL`

**Performance metrics:**
- Save Meta token per client: [meta-graph-api.md](meta-graph-api.md)
- Clients → [select] → Meta section
- Paste: Page ID, Instagram ID, access token
- Token encrypted (AES-256-GCM), only last 4 digits visible

---

## Client Onboarding Journey

### First Login

**Receive:**
- WhatsApp message with email + temporary password
- Portal URL

**Login page:** `/login`
1. Enter email + temporary password
2. Auto-redirect to `/workspace/overview`
3. **Yellow banner appears:** "Set your password"

### Password Change Flow

**Route:** `/workspace` (any tab)

**Banner prompt:**
- "Your password is temporary. Set your own to keep this account secure."
- Button: **Set my password**

**Dialog:**
1. New password (min 8 chars)
2. Confirm password
3. Submit → saves + signs out all other devices
4. Banner disappears permanently

**Password forgotten:**
- `/login` → **Forgot your password?**
- Opens WhatsApp with pre-filled message to staff
- Staff uses **Clients → [client] → Reset password**

### Client Landing Experience

**Default tab:** Approvals (if content pending)

**Visible tabs:**
- Approvals (badge: posts needing review)
- Calendar (read-only view)
- Uploads (badge: open asset requests)
- Documents
- Overview
- **More:** Performance, Tasks, Log out

**What they can do:**
- ✅ Approve posts
- ✅ Request changes (with comments)
- ✅ Upload files to requests
- ✅ Download documents
- ✅ View performance metrics
- ✅ Mark their tasks complete
- ❌ Edit/delete content
- ❌ Edit/delete uploads
- ❌ See other clients
- ❌ Access `/admin`

---

## Daily Workflows

### Staff Workflow

**Morning routine:**
1. Login → Overview (all clients or select one)
2. Check badges: Approvals, Files
3. Review **Approvals** tab: revision requests
4. Check **Files** tab: pending uploads

**Content creation:**
1. **Calendar** → Click day → Add content
2. Fill: title, type, platforms, caption, date
3. Status: Draft (not visible to client)
4. Add creatives: upload (max 100MB) or paste link
   - Supported: Google Drive, YouTube, Instagram, Facebook, Vimeo, Loom, direct URLs

**Send for approval:**
- **Method 1:** Approvals → Upload for approval → fill form
- **Method 2:** Calendar → open post → Send for approval
- **Result:** Status → `In review`, client sees in Approvals tab

**Client feedback:**
- **Approved:** Status → `Approved` (staff marks `Scheduled` or `Published`)
- **Changes requested:** Status → `Revision requested`, view comments, make edits, resend

### Client Workflow

**Check approvals:**
1. Login → Approvals tab (badge shows count)
2. Click post → view creatives
3. Play videos/images inline (Drive, YouTube, etc.)
4. Decision:
   - **Approve** (1 click, no confirmation)
   - **Ask for changes** (add comment, then submit)

**Upload files:**
1. Uploads tab (badge shows open requests)
2. Click request → see description
3. Upload files (some allow multiple, others single)
4. Status: `Pending fulfilment` → staff notified

**View performance:**
1. Performance tab → 12-month chart
2. See: Profile views, Post reach, Engagement
3. Monthly breakdown table

---

## Session & Security

**Session duration:** 30 days (sliding window)
- Auto-refresh: once per 24h while app open
- Cookie: `payload-token` (HTTP-only, SameSite=Lax, Secure in prod)

**Rate limits:**
| Action    | Limit       | Key        |
| --------- | ----------- | ---------- |
| Login     | 5 / 15 min  | IP + email |
| Presign   | 30 / 1 min  | User ID    |
| Feedback  | 10 / 1 min  | User ID    |
| Meta sync | 1 / 5 min   | Client ID  |

**Account lockout:**
- 10 failed login attempts → locked 10 minutes
- Automatic unlock (no manual intervention)

**Password requirements:**
- Minimum: 8 characters
- Maximum: 200 characters
- No complexity rules (letters, numbers, symbols all optional)

---

## Troubleshooting Common Issues

| Issue                            | Solution                                                |
| -------------------------------- | ------------------------------------------------------- |
| Can't access `/admin` (client)   | Expected. Use `/workspace` only.                        |
| "Account locked"                 | Wait 10 min or have staff reset password.               |
| Temporary password doesn't work  | Check spaces, case-sensitive. Have staff reset.         |
| "Set password" banner won't go   | Ensure new password is 8+ chars and matches confirm.    |
| File upload fails                | R2 not configured. See [cloudflare-r2.md](cloudflare-r2.md). |
| Performance shows "No data"      | Meta token not saved or manual entry needed.            |

Full troubleshooting: [troubleshooting.md](troubleshooting.md)

---

## Key Differences from Typical CMS

**No role selection:**
- First account = staff (automatic)
- Additional accounts = created by staff in Clients tab
- Role enforcement: Payload `access` + repository scoping

**Password model:**
- Staff: set their own, never expires, can self-reset via email
- Client: temporary (staff-generated) → must change on first login → only staff can reset

**No `/admin` for clients:**
- `/admin` → staff only (developer fallback)
- `/workspace` → staff (all data) + clients (tenant-scoped)

**Tenant isolation:**
- Clients see only their data
- Enforced at repository layer (not just UI hiding)
- Staff can switch between clients or view "All clients"
