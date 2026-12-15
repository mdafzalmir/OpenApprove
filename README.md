# SMM Portal

An open-source social media management and client approval portal.

- **Staff** (the social media manager) plan content for each client, send creatives for approval, request files, share documents and record monthly results.
- **Clients** log in on their phone, approve or ask for changes, upload what was asked for and download documents.

Built with Next.js 16, Payload CMS 3, PostgreSQL (Supabase), Cloudflare R2 and Tailwind CSS. Free to host on Netlify. MIT licensed.

## Documentation

| Guide | Read it when you want to |
|---|---|
| [Connecting a database](docs/database-setup.md) | Set up Supabase or PostgreSQL on your computer |
| [Cloudflare R2](docs/cloudflare-r2.md) | Get the R2 keys for file uploads, step by step |
| [Meta Graph API](docs/meta-graph-api.md) | Get a client's Page ID, Instagram ID and access token |
| [User handbook](docs/user-handbook.md) | Learn how staff and clients use the app |
| [Database reference](docs/database.md) | See every table, with sample rows |
| [Deploying to Netlify](docs/deployment-netlify.md) | Put the app online |
| [Troubleshooting](docs/troubleshooting.md) | Fix a setup error |

## Project status

| Phase | Adds | Status |
|---|---|---|
| 1 | Database, admin panel, login, roles, workspace layout | Done |
| 2 | One-step "New client" with an auto-planned 30-day calendar, Overview | Next |
| 3 | Calendar, approvals, comments | Planned |
| 4 | Direct uploads to R2, asset requests, documents, tasks | Planned |
| 5 | Monthly metrics, "Sync Meta now" | Planned |
| 6 | Installable app (PWA), polish | Planned |

Until later phases land, workspace tabs show empty states, and every record can be created in the admin panel at `/admin`.

---

## Quick start (local)

### What you need

| Tool | Version | Check with | Get it |
|---|---|---|---|
| Node.js | 24 LTS, or 26.13.1+ | `node -v` | [nodejs.org](https://nodejs.org) |
| pnpm | 10+ | `pnpm -v` | `npm install -g pnpm` |
| Git | any | `git --version` | [git-scm.com](https://git-scm.com) |
| PostgreSQL | 15+ | | Free [Supabase](https://supabase.com) project, or installed locally |

Cloudflare R2 and Meta are **optional** to get started.

### 1. Download and install

```bash
git clone <your-repo-url> smm-portal
cd smm-portal
pnpm install
```

### 2. Create `.env`

```bash
cp .env.example .env            # macOS / Linux
Copy-Item .env.example .env     # Windows PowerShell
```

`.env` has one `NAME=value` per line, with no quotes or commas. Never commit it.

### 3. Add two secret keys

Run each command and paste its output into `.env`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"     # PAYLOAD_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"  # ENCRYPTION_KEY
```

Keep both values fixed. Changing `PAYLOAD_SECRET` logs everyone out, and changing `ENCRYPTION_KEY` makes saved Meta tokens unreadable.

### 4. Connect a database

Follow **[docs/database-setup.md](docs/database-setup.md)**. In short:

| Option | `DATABASE_URL` | `DATABASE_MIGRATE_URL` |
|---|---|---|
| Supabase | Transaction pooler string, port 6543, ending with `?pgbouncer=true` | Session pooler string, port 5432 |
| Local PostgreSQL | `postgresql://postgres:<password>@127.0.0.1:5432/smm_portal` | leave empty |

### 5. Create the tables and demo data

```bash
pnpm migrate
pnpm seed
```

`pnpm migrate` should print `Migrated: 20261215_185441_initial` and `Migrated: 20261215_190000_enable_rls`. `pnpm seed` is safe to run again.

### 6. Start the app

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) and log in with a demo account below.

### Demo logins

Created by `pnpm seed`. Change these passwords before you show the app to anyone.

| Role | Email | Password |
|---|---|---|
| Staff | `staff@example.com` | `demo-staff-2026` |
| Client (Acme Cafe) | `client.acme@example.com` | `demo-client-2026` |
| Client (Bloom Studio) | `client.bloom@example.com` | `demo-client-2026` |
| Client (Northwind Fitness) | `client.northwind@example.com` | `demo-client-2026` |

If you skip the seeder, open `/admin` and create the first account. The first account is always staff.

### Next steps

1. Set your agency name and packages in `/admin`. The [user handbook](docs/user-handbook.md#first-time-setup-staff-about-5-minutes) covers this.
2. Add file storage with [Cloudflare R2](docs/cloudflare-r2.md) (needed for client uploads).
3. Save each client's [Meta token](docs/meta-graph-api.md) (needed for automatic performance numbers).
4. [Deploy to Netlify](docs/deployment-netlify.md).

---

## Environment variables

| Variable | Needed | Guide |
|---|---|---|
| `DATABASE_URL`, `DATABASE_MIGRATE_URL` | Yes | [database-setup.md](docs/database-setup.md) |
| `PAYLOAD_SECRET`, `ENCRYPTION_KEY` | Yes | Step 3 above |
| `NEXT_PUBLIC_SITE_URL` | Yes | `http://localhost:3000` locally, your real address online |
| `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_URL` | For uploads | [cloudflare-r2.md](docs/cloudflare-r2.md) |
| `META_GRAPH_VERSION`, `DEMO_MODE` | Optional | [meta-graph-api.md](docs/meta-graph-api.md) |
| `DATABASE_POOL_MAX`, `NEXT_PUBLIC_ENABLE_PWA` | Optional | Comments in `.env.example` |

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Run locally at `http://localhost:3000` |
| `pnpm build` / `pnpm start` | Production build / run it |
| `pnpm migrate` | Create or update database tables |
| `pnpm migrate:create <name>` | New migration after changing a collection |
| `pnpm seed` | Load demo data |
| `pnpm test` | Run unit tests once |
| `pnpm lint` / `pnpm typecheck` | Check code style and types |
| `pnpm generate:types` | Refresh `src/payload-types.ts` after changing collections |

## Project structure

```
src/
  app/(frontend)/     Login and workspace pages
  app/(payload)/      Admin panel and REST API (generated by Payload)
  collections/        Database tables (Payload collections)
  server/             Backend: controllers → services → repositories
  components/         UI (shadcn/ui), app shell
  lib/                Constants, dates, crypto, rate limiter, calendar generator
  migrations/         Database migrations
scripts/seed.ts       Demo data
docs/                 Guides linked above
```

## License

[MIT](LICENSE). Replace `<Your Name>` in `LICENSE` with the copyright holder.
