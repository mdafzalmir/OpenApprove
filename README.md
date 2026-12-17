# OpenApprove

> A production-ready social media management and client approval system built for agencies and freelance social media managers.

**Staff** manage content calendars, send creatives for approval, request assets, and track performance across multiple clients. **Clients** approve content, upload files, and monitor results—all from their phone.

Built by [**Md Afzal Mir**](https://afzl.in) as a full-stack project demonstrating modern web architecture, secure multi-tenant design, and production deployment practices.

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)

## 🚀 Tech Stack

- **Frontend:** Next.js 15 (App Router), React Server Components, Tailwind CSS v4
- **Backend:** Payload CMS 3, TypeScript strict mode, layered architecture
- **Database:** PostgreSQL 15+ with Drizzle ORM (Supabase-ready)
- **Storage:** Cloudflare R2 (direct uploads, presigned URLs)
- **Security:** AES-256-GCM encryption, rate limiting, RBAC, tenant isolation
- **Deployment:** Netlify (serverless), zero-downtime migrations
- **Testing:** Vitest for business logic, end-to-end validated

## ✨ Key Features

- **One-click client onboarding:** Generate 30-day calendar with smart defaults
- **Approval workflow:** Visual content review with inline preview (Drive, YouTube, Instagram, Facebook)
- **Direct-to-R2 uploads:** Browser → R2 (no server proxy), 100MB max, presigned URLs
- **Multi-tenant by design:** Repository-layer tenant scoping, encrypted secrets per client
- **Meta Graph API integration:** Automatic performance sync (views, reach, engagement)
- **Mobile-first UI:** Responsive workspace, bottom navigation, 44px touch targets
- **Role-based access:** Staff see everything, clients see only their data
- **PWA-ready:** Installable app, offline-capable service worker (Phase 6)

## 🏗️ Architecture Highlights

This project demonstrates production-grade patterns I've refined through freelance work and academic research:

### Layered Backend (Separation of Concerns)
```
UI (RSC) → Controllers (validation, rate limits)
         → Services (business logic, workflows)
         → Repositories (data access, tenant scoping)
         → Payload Local API / Drizzle / R2 SDK
```

- **Controllers** validate with Zod, enforce rate limits, return `ActionResult<T>`
- **Services** own cross-collection workflows (approval flow, client onboarding)
- **Repositories** are the single source of tenant isolation—double enforcement with Payload `access`

### Security Model
- **Secrets:** AES-256-GCM with per-tenant AAD (additional authenticated data)
- **Sessions:** HTTP-only cookies, 30-day sliding window, automatic refresh
- **Rate limiting:** In-memory sliding window (login: 5/15min, uploads: 30/min, feedback: 10/min)
- **Upload safety:** Presigned URLs (5min expiry), MIME allowlist, HEAD verification, CORS origin lock

### Database Design
- **Multi-tenant:** Every query filtered by `client` FK, enforced at repository layer
- **Audit trail:** Collection hooks log all changes (staff edits in `/admin` are captured too)
- **Migrations:** Payload → Drizzle migrations, forward-only, Supabase-compatible
- **RLS enabled:** Blocks Supabase's public data API (defense in depth)

## 📸 Screenshots

_[Add screenshots here: workspace overview, approval flow, mobile UI, calendar view]_

## 💼 Why This Project?

As a final-year student and freelance developer, I built this to:

1. **Solve a real problem:** Social media agencies coordinate approvals via WhatsApp screenshots—slow, error-prone, unprofessional. This gives them a branded client portal.
2. **Demonstrate full-stack skills:** Next.js 15 SSR/RSC, Payload CMS internals, PostgreSQL query optimization, Cloudflare Workers ecosystem, cryptography, serverless deployment.
3. **Show production thinking:** Rate limiting, tenant isolation, encrypted secrets, audit logs, zero-trust upload flow, mobile-first UX, accessibility (WCAG AA), monitoring hooks.
4. **Open-source contribution:** MIT licensed—agencies can self-host, developers can learn from the codebase.

This project represents 200+ hours of design, development, testing, and documentation. Every pattern here is production-validated through my freelance client work.

## 🔗 Connect

- **Portfolio:** [afzl.in](https://afzl.in)
- **GitHub:** [@mdafzalmir](https://github.com/mdafzalmir)
- **LinkedIn:** [linkedin.com/in/mdafzalmir](https://linkedin.com/in/mdafzalmir)
- **Twitter:** [@mdafzalmir](https://twitter.com/mdafzalmir)
- **Email:** [work@afzl.in](mailto:work@afzl.in)

💼 **Open to opportunities:** Full-stack roles, contract projects, or collaborations on SaaS/multi-tenant systems.

---

---

## 📚 Documentation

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

| Phase | Features                                                                 | Status      |
| ----- | ------------------------------------------------------------------------ | ----------- |
| 1     | Database, admin panel, auth, RBAC, workspace shell                       | ✅ Complete |
| 2     | Client onboarding (one-click calendar generation), overview dashboard    | ✅ Complete |
| 3     | Calendar (month/day view), approval workflow, comments                   | 🚧 In Progress |
| 4     | Direct R2 uploads, asset requests, document sharing, tasks               | 📋 Planned  |
| 5     | Monthly metrics, Meta Graph sync, performance charts                     | 📋 Planned  |
| 6     | PWA (installable app), offline mode, polish, telemetry                   | 📋 Planned  |

Staff manage everything in the workspace (clients, calendar, approvals, files, tasks, performance) via dialogs. The Payload admin at `/admin` is a developer fallback only.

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

**Built with ❤️ by [Md Afzal Mir](https://afzl.in)**

⭐ Star this repo if you find it useful! | 🐛 [Report bugs](https://github.com/mdafzalmir/openapprove/issues) | 💬 [Request features](https://github.com/mdafzalmir/openapprove/discussions)

</div>
