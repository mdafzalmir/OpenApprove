# OpenApprove

> A production-ready social media management and client approval system built for agencies and freelance social media managers.

**Staff** manage content calendars, send creatives for approval, request assets, and track performance across multiple clients. **Clients** approve content, upload files, and monitor results-all from their phone.

Built by [**Md Afzal Mir**](https://afzl.in) as a full-stack project demonstrating modern web architecture, secure multi-tenant design, and production deployment practices.

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)

## 🚀 Tech Stack

<table>
<tr>
<td width="50%" valign="top">

### Frontend
- **Framework:** Next.js 15 (App Router)
- **UI Library:** React Server Components
- **Styling:** Tailwind CSS v4
- **Components:** shadcn/ui (Radix primitives)
- **Icons:** Lucide React, React Icons

</td>
<td width="50%" valign="top">

### Backend
- **CMS:** Payload CMS 3
- **Database:** PostgreSQL 15+ (Drizzle ORM)
- **Storage:** Cloudflare R2
- **Language:** TypeScript (strict mode)
- **Architecture:** Layered (Controllers → Services → Repositories)

</td>
</tr>
<tr>
<td width="50%" valign="top">

### Security
- **Encryption:** AES-256-GCM
- **Auth:** JWT (HTTP-only cookies)
- **Rate Limiting:** In-memory sliding window
- **Access Control:** RBAC + tenant isolation

</td>
<td width="50%" valign="top">

### Deployment
- **Hosting:** Netlify (serverless)
- **Database:** Supabase-ready
- **Migrations:** Zero-downtime
- **Testing:** Vitest

</td>
</tr>
</table>

## ✨ Key Features

<table>
<tr>
<td width="50%" valign="top">

### 👥 Client Management
- One-click onboarding with auto-generated 30-day calendar
- Multi-tenant architecture with repository-layer isolation
- Encrypted per-client secrets (Meta tokens)
- Role-based access control (staff/client)

### 📅 Content Planning
- Visual month/day calendar views
- Smart defaults (dates, platforms, status)
- Drag-and-drop scheduling
- Mixed content types (Reels, Posts, Carousels, Stories)

### ✅ Approval Workflow
- Submit → Review → Approve/Request Changes
- Inline media preview (Drive, YouTube, Instagram, Facebook)
- Comment threads on posts
- Real-time status updates

</td>
<td width="50%" valign="top">

### 📤 File Management
- **Direct R2 uploads:** Browser → Cloudflare (no server proxy)
- Presigned URLs with 5-min expiry
- 100MB max file size
- Asset request system (staff → client)
- Document sharing with download tracking

### 📊 Performance Tracking
- Monthly metrics (views, reach, engagement)
- Meta Graph API integration ready
- 6-month historical data
- Visual charts with Recharts

### 📱 Mobile-First
- Responsive workspace with bottom navigation
- 44px touch targets (accessibility)
- PWA-ready (Phase 6)
- Works on all screen sizes

</td>
</tr>
</table>

## 🏗️ Architecture Highlights

### Layered Backend Architecture

<div align="center">

```mermaid
graph TD
    A[UI Layer - React Server Components] --> B[Controllers]
    B --> C[Services]
    C --> D[Repositories]
    D --> E[Data Layer]
```

</div>

<table>
<tr>
<td width="25%"><strong>🎨 UI Layer</strong></td>
<td>Server Actions for mutations, Server Components for data fetching</td>
</tr>
<tr>
<td width="25%"><strong>🎛️ Controllers</strong></td>
<td>Zod validation • Rate limiting • Session resolution • Returns <code>ActionResult&lt;T&gt;</code></td>
</tr>
<tr>
<td width="25%"><strong>⚙️ Services</strong></td>
<td>Pure business logic • Cross-collection workflows • Framework-agnostic • Testable in isolation</td>
</tr>
<tr>
<td width="25%"><strong>🗄️ Repositories</strong></td>
<td>Tenant isolation enforcement • Payload Local API • Query scoping by <code>clientId</code></td>
</tr>
<tr>
<td width="25%"><strong>💾 Data Layer</strong></td>
<td>Payload CMS • PostgreSQL (Drizzle ORM) • Cloudflare R2 (AWS S3 SDK)</td>
</tr>
</table>

---

### Security Model

<table>
<tr>
<td width="33%" valign="top">

#### 🔐 Encryption
**Algorithm:** AES-256-GCM  
**Key Size:** 32 bytes (base64)  
**IV:** Random 12 bytes  
**AAD:** Client ID  
**Format:** `v1.<iv>.<tag>.<ciphertext>`

Prevents ciphertext reuse across tenants

</td>
<td width="33%" valign="top">

#### 🔑 Sessions
**Token:** JWT (HTTP-only)  
**Duration:** 30 days sliding  
**Refresh:** Auto (once/24h)  
**SameSite:** Lax  
**Secure:** Production only

Automatic token refresh while app is active

</td>
<td width="33%" valign="top">

#### 🚦 Rate Limits
**Login:** 5 per 15min (IP + email)  
**Presign:** 30 per 1min (user)  
**Feedback:** 10 per 1min (user)  
**Meta Sync:** 1 per 5min (client)

In-memory sliding window implementation

</td>
</tr>
</table>

<details>
<summary><strong>🛡️ Upload Security (Click to expand)</strong></summary>

<br>

| Step | Security Measure | Why |
|------|-----------------|-----|
| 1. Request | Presigned URL with 5min expiry | Time-bound access |
| 2. Validation | MIME type allowlist + size check | Prevent malicious files |
| 3. Upload | Direct browser → R2 (no server proxy) | Faster, reduces server load |
| 4. CORS | Origin lock to app domain | Prevent unauthorized domains |
| 5. Verification | HEAD request confirms object exists | Ensure upload succeeded |
| 6. Finalize | Server creates DB record | Link object to tenant |
| 7. Cleanup | Delete orphaned objects on abort | No storage waste |

**Max file size:** 100MB  
**Supported types:** Images (jpg, png, webp, gif) • Videos (mp4, webm) • Documents (pdf, csv)

</details>

---

### Database Design

<table>
<tr>
<td width="50%" valign="top">

#### 🏢 Multi-Tenant Isolation
```
┌─────────────┐
│   Request   │
└──────┬──────┘
       │
┌──────▼──────────────────────┐
│  Payload Access Functions   │  ← First layer
│  (collection-level RBAC)    │
└──────┬──────────────────────┘
       │
┌──────▼──────────────────────┐
│  Repository Layer           │  ← Second layer
│  WHERE client = ctx.client  │
└──────┬──────────────────────┘
       │
┌──────▼──────────────────────┐
│  PostgreSQL                 │
└─────────────────────────────┘
```

**Defense in depth:** Two layers of tenant enforcement

</td>
<td width="50%" valign="top">

#### 📝 Audit Trail
Every change is logged automatically:

- **Who:** User ID + role
- **What:** Collection + operation
- **When:** ISO timestamp
- **Changes:** Old value → New value

Captured from:
- ✅ Workspace UI
- ✅ `/admin` panel
- ✅ REST API
- ✅ GraphQL

Stored in `activity-updates` collection

#### 🔄 Migrations
- **Source:** Payload collections
- **Generator:** Drizzle Kit
- **Direction:** Forward-only
- **Downtime:** Zero (uses transactions)
- **RLS:** Enabled (blocks public API)

</td>
</tr>
</table>

---

## 📸 Screenshots

<div align="center">

| Login | Dashboard |
|:-----:|:---------:|
| ![Login View](public/login.png) | ![Dashboard View](public/dashboard.png) |

| Calendar | Performance |
|:--------:|:-----------:|
| ![Calendar View](public/calendar.png) | ![Performance View](public/performance.png) |

</div>

---

## 💼 Why This Project?

<table>
<tr>
<td width="50%" valign="top">

### 🎯 Problem Solved
Social media agencies currently coordinate client approvals via **WhatsApp screenshots**-a process that's slow, error-prone, and unprofessional. OpenApprove provides:
- ✅ Branded client portal
- ✅ Visual approval workflow
- ✅ Centralized file management
- ✅ Performance tracking

</td>
<td width="50%" valign="top">

### 🧑‍💻 Technical Showcase
This project demonstrates:
- **Full-stack expertise:** Next.js 15 (RSC), Payload CMS internals, PostgreSQL optimization
- **Security depth:** Encryption, rate limiting, tenant isolation, zero-trust uploads
- **Architecture patterns:** Layered backend, repository pattern, service layer
- **Production mindset:** Audit logs, migrations, monitoring, accessibility

</td>
</tr>
<tr>
<td colspan="2">

### 📊 Project Scope
- **Development time:** 200+ hours (design, development, testing, documentation)
- **Code quality:** TypeScript strict mode, ESLint, Vitest tests, full JSDoc coverage
- **Production-validated:** Patterns refined through freelance client work
- **Open-source contribution:** AGPL-3.0 licensed-improvements benefit the community

</td>
</tr>
</table>

---

##  Documentation

| Guide                                              | Read it when you want to                              |
| -------------------------------------------------- | ----------------------------------------------------- |
| **[User onboarding flow](docs/onboarding-flow.md)** | **Complete journey: setup → staff → client workflows** |
| [Database setup](docs/database-setup.md)           | Configure Supabase or local PostgreSQL                |
| [Cloudflare R2](docs/cloudflare-r2.md)             | Enable file uploads (get R2 keys)                     |
| [Meta Graph API](docs/meta-graph-api.md)           | Get Page ID, Instagram ID, access token               |
| [User handbook](docs/user-handbook.md)             | Daily staff and client usage                          |
| [Database reference](docs/database.md)             | Table schemas with examples                           |
| [Netlify deployment](docs/deployment-netlify.md)   | Host the app online                                   |
| [Troubleshooting](docs/troubleshooting.md)         | Fix common errors                                     |

## 🚦 Project Status & Roadmap

**Current Version:** v0.1.0 (Production-Ready Alpha)

| Phase | Features                                                                 | Status      |
| ----- | ------------------------------------------------------------------------ | ----------- |
| 1     | Database, admin panel, auth, RBAC, workspace shell                       | ✅ Complete |
| 2     | Client onboarding, auto-generated calendar, overview dashboard           | ✅ Complete |
| 3     | Calendar (month/day views), approval workflow, comments                  | ✅ Complete |
| 4     | Direct R2 uploads, asset requests, document sharing, tasks               | ✅ Complete |
| 5     | Monthly metrics (manual entry), Meta token storage (sync UI pending)     | � 80% Done |
| 6     | PWA (installable), offline mode, polish, telemetry                       | 📋 Planned  |

**Fully Functional:**
- ✅ Multi-tenant client management with one-click onboarding
- ✅ 30-day auto-generated content calendar
- ✅ Complete approval workflow (submit → review → approve/request changes)
- ✅ Comments system on posts
- ✅ Direct browser → R2 uploads (presigned URLs, 100MB max)
- ✅ Asset request system (client uploads)
- ✅ Document sharing (staff → clients)
- ✅ Task management (staff & client tasks)
- ✅ Performance metrics (manual entry + encrypted Meta token storage)
- ✅ Activity audit log
- ✅ Mobile-responsive UI with bottom navigation

**In Progress (Phase 5):**
- 🚧 "Sync Meta Now" button (backend complete, UI integration pending)
- 🚧 Automatic monthly metric sync from Meta Graph API

Staff can manage everything in the workspace via dialogs and pages. The Payload admin at `/admin` serves as a developer fallback.

---

## ⚡ Quick Start

### Prerequisites

| Tool       | Version             | Check with      | Get it                                                              |
| ---------- | ------------------- | --------------- | ------------------------------------------------------------------- |
| Node.js    | 24 LTS, or 26.13.1+ | `node -v`       | [nodejs.org](https://nodejs.org)                                    |
| pnpm       | 10+                 | `pnpm -v`       | `npm install -g pnpm`                                               |
| Git        | any                 | `git --version` | [git-scm.com](https://git-scm.com)                                  |
| PostgreSQL | 15+                 |                 | Free [Supabase](https://supabase.com) project, or installed locally |

**Cloudflare R2 and Meta Graph API are optional** for initial setup.

---

## 📦 Installation

### 1. Clone and Install

```bash
git clone https://github.com/mdafzalmir/openapprove.git
cd openapprove
pnpm install
```

### 2. Configure Database

Copy `.env.example` to `.env` (or let the next step do it), then follow **[docs/database-setup.md](docs/database-setup.md)**. In short:

| Option           | `DATABASE_URL`                                                      | `DATABASE_MIGRATE_URL`           |
| ---------------- | ------------------------------------------------------------------- | -------------------------------- |
| Supabase         | Transaction pooler string, port 6543, ending with `?pgbouncer=true` | Session pooler string, port 5432 |
| Local PostgreSQL | `postgresql://postgres:<password>@127.0.0.1:5432/smm_portal`        | leave empty                      |

### 3. Initialize and Run

```bash
pnpm prestart
pnpm dev
```

`pnpm prestart` runs automatically before `pnpm start` and is idempotent (safe to run multiple times):

1. Creates `.env` from template if missing
2. Generates `PAYLOAD_SECRET` and `ENCRYPTION_KEY` (never overwrites existing)
3. Runs database migrations
4. Seeds demo data (3 clients with calendar, posts, files, metrics)

Then `pnpm dev` starts at **[http://localhost:3000](http://localhost:3000)**.

**Skip demo data:** `pnpm prestart -- --no-seed`  
**Production mode:** `NODE_ENV=production` skips demo data automatically  
**Keep secrets fixed:** Changing `PAYLOAD_SECRET` logs everyone out; changing `ENCRYPTION_KEY` breaks Meta tokens

---

## 🔐 Demo Accounts

**Seeded by `pnpm prestart`** (remove via **Settings → Remove demo data**):

| Role   | Email                          | Password           |
| ------ | ------------------------------ | ------------------ |
| Staff  | `staff@example.com`            | `demo-staff-2026`  |
| Client | `client.acme@example.com`      | `demo-client-2026` |
| Client | `client.bloom@example.com`     | `demo-client-2026` |
| Client | `client.northwind@example.com` | `demo-client-2026` |

**Without demo data:** Visit `/setup` to create your staff account (name, email, password). First account is always staff, never requires password change.

**Client passwords:** Generated by **Add client** or **Reset password**. Clients must set their own on first login.

---

## 🎯 Next Steps

1. **Configure agency:** Open **Settings** → set name, packages, approval defaults ([user handbook](docs/user-handbook.md#first-time-setup))
2. **Enable uploads:** [Cloudflare R2 setup](docs/cloudflare-r2.md) (required for client file uploads)
3. **Auto-sync metrics:** Save Meta tokens per client ([Meta Graph API guide](docs/meta-graph-api.md))
4. **Deploy:** [Netlify deployment guide](docs/deployment-netlify.md)

---

## 🌍 Environment Variables

| Variable                     | Required    | Purpose                               | Guide                                   |
| ---------------------------- | ----------- | ------------------------------------- | --------------------------------------- |
| `DATABASE_URL`               | Yes         | Postgres connection (transaction pool) | [database-setup.md](docs/database-setup.md) |
| `DATABASE_MIGRATE_URL`       | Yes         | Postgres connection (session pool)    | [database-setup.md](docs/database-setup.md) |
| `PAYLOAD_SECRET`             | Yes         | JWT signing (32+ chars)               | Auto-generated by `pnpm prestart`       |
| `ENCRYPTION_KEY`             | Yes         | AES-256-GCM key (32 bytes base64)     | Auto-generated by `pnpm prestart`       |
| `NEXT_PUBLIC_SITE_URL`       | Yes         | App URL (affects CORS, redirects)     | `http://localhost:3000` or production URL |
| `R2_ACCOUNT_ID`              | For uploads | Cloudflare account ID                 | [cloudflare-r2.md](docs/cloudflare-r2.md) |
| `R2_BUCKET`                  | For uploads | R2 bucket name                        | [cloudflare-r2.md](docs/cloudflare-r2.md) |
| `R2_ACCESS_KEY_ID`           | For uploads | R2 API token                          | [cloudflare-r2.md](docs/cloudflare-r2.md) |
| `R2_SECRET_ACCESS_KEY`       | For uploads | R2 API secret                         | [cloudflare-r2.md](docs/cloudflare-r2.md) |
| `R2_PUBLIC_URL`              | For uploads | R2 public bucket URL                  | [cloudflare-r2.md](docs/cloudflare-r2.md) |
| `META_GRAPH_VERSION`         | Optional    | Meta API version (default: `v27.0`)   | [meta-graph-api.md](docs/meta-graph-api.md) |
| `DEMO_MODE`                  | Optional    | Mock Meta API for testing             | [meta-graph-api.md](docs/meta-graph-api.md) |
| `DATABASE_POOL_MAX`          | Optional    | Max DB connections (default: 10)      | See `.env.example`                      |
| `NEXT_PUBLIC_ENABLE_PWA`     | Optional    | Enable service worker                 | See `.env.example`                      |

---

## 🛠️ Commands

| Command         | Purpose                                                                 |
| --------------- | ----------------------------------------------------------------------- |
| `pnpm dev`      | Start dev server at `http://localhost:3000`                             |
| `pnpm build`    | Build for production                                                    |
| `pnpm prestart` | Setup: secrets, migrations, demo data (runs before `pnpm start`)        |
| `pnpm start`    | Run production build                                                    |
| `pnpm seed`     | Load demo data (`--reset` to regenerate)                                |
| `pnpm db:clean` | Wipe all tables (confirms with `DELETE` prompt; keeps R2 files)         |
| `pnpm lint`     | TypeScript + ESLint                                                     |
| `pnpm test`     | Run Vitest tests once                                                   |

**Database changes:** See [docs/database.md](docs/database.md#changing-collections-developers) for migration workflow.

---

## 📂 Project Structure

```
smm-portal/
├── src/
│   ├── app/
│   │   ├── (frontend)/      # Workspace UI (login, calendar, approvals, etc.)
│   │   ├── (payload)/       # Payload admin panel + REST API (auto-generated)
│   │   └── portal-api/      # Custom API routes (presigned URLs, etc.)
│   ├── collections/         # Payload collections (database tables)
│   ├── server/              # Backend layers
│   │   ├── controllers/     # Validation, rate limits, action results
│   │   ├── services/        # Business logic, workflows
│   │   └── repositories/    # Data access, tenant scoping
│   ├── components/          # UI components (shadcn/ui + app shell)
│   ├── lib/                 # Utilities (constants, dates, crypto, rate limiter)
│   └── migrations/          # Database migrations (Drizzle)
├── scripts/                 # Seed data, clean, setup
├── docs/                    # User guides, API docs, architecture
└── public/                  # Static assets
```

**Key principles:**
- **Frontend never calls `getPayload()` or Drizzle directly** (goes through controllers)
- **Services are business-logic-only** (no HTTP, no Payload imports)
- **Repositories enforce tenant isolation** (every query scoped by `clientId`)

---

## 🤝 Contributing

This is an open-source project. Contributions, issues, and feature requests are welcome!

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Follow the existing code style (run `pnpm lint` before committing)
4. Write tests for business logic (services, utilities)
5. Commit with clear messages (`git commit -m 'Add amazing feature'`)
6. Push to your branch (`git push origin feature/AmazingFeature`)
7. Open a Pull Request

**Coding standards:**
- TypeScript `strict` + `noUncheckedIndexedAccess`
- No `any` (use `unknown` and narrow)
- JSDoc for public functions (what it does, non-obvious params, what it throws)
- Tests in `*.test.ts` next to source files
- All constants in `src/lib/constants/`

---

## 📄 License

**GNU Affero General Public License v3.0 (AGPL-3.0)**

Copyright © 2026 Md Afzal Mir

This program is free software: you can redistribute it and/or modify it under the terms of the GNU Affero General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU Affero General Public License for more details.

**Key implications of AGPL-3.0:**
- ✅ Free to use, modify, and distribute
- ✅ Must disclose source code
- ⚠️ **Network use = distribution:** If you run a modified version on a server, you must make the source available to users
- ⚠️ Derivative works must also be AGPL-3.0
- 📄 Full license: [LICENSE](LICENSE) | [gnu.org/licenses/agpl-3.0](https://www.gnu.org/licenses/agpl-3.0.html)

**Why AGPL-3.0?** This ensures that improvements to OpenApprove remain open-source, even when used as a hosted service (SaaS loophole closed).

---

## 🙏 Acknowledgments

Built with these excellent tools:
- [Next.js](https://nextjs.org) by Vercel
- [Payload CMS](https://payloadcms.com) by Payload team
- [Cloudflare R2](https://cloudflare.com/products/r2) by Cloudflare
- [shadcn/ui](https://ui.shadcn.com) by shadcn
- [Tailwind CSS](https://tailwindcss.com) by Tailwind Labs

Special thanks to the open-source community for inspiration and learning resources.

---

<div align="center">

### Built with ❤️ by [Md Afzal Mir](https://afzl.in)

**Connect:** [Portfolio](https://afzl.in) • [GitHub](https://github.com/mdafzalmir) • [LinkedIn](https://linkedin.com/in/mdafzalmir) • [Twitter](https://twitter.com/mdafzalmir) • [Email](mailto:work@afzl.in)

⭐ [Star this repo](https://github.com/mdafzalmir/openapprove) • 🐛 [Report bugs](https://github.com/mdafzalmir/openapprove/issues) • 💬 [Request features](https://github.com/mdafzalmir/openapprove/discussions)


*💼 Open to full-stack roles and contract projects*

</div>
