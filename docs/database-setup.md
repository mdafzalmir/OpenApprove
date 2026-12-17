# Connecting a database

SMM Portal needs PostgreSQL 15+. Choose one:

- [Supabase](#supabase-free-cloud) (free, cloud-hosted, recommended)
- [Local PostgreSQL](#local-postgresql) (offline development)

After setup, return to [README](../README.md#3-get-the-database-ready-then-start) and run `pnpm prestart`.

---

## Supabase (free cloud)

### 1. Create project

1. Sign up at [supabase.com](https://supabase.com)
2. Click **New project**
3. Fill in:
   - **Name:** `smm-portal`
   - **Password:** Generate and copy (save this!)
   - **Region:** Closest to users (India: `South Asia (Mumbai)`)
4. **Create new project** (takes ~2 min)

### 2. Get connection strings

1. Click **Connect** at top
2. Copy **Transaction pooler** (port **6543**) → `DATABASE_URL`
3. Copy **Session pooler** (port **5432**) → `DATABASE_MIGRATE_URL`

> **Why two?** Transaction pooler handles serverless connections. Migrations need session pooler for full Postgres features.

### 3. Add to `.env`

Replace `[YOUR-PASSWORD]` with your password. Add `?pgbouncer=true` to the 6543 URL:

```env
DATABASE_URL=postgresql://postgres.abc123:MyPass@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true
DATABASE_MIGRATE_URL=postgresql://postgres.abc123:MyPass@aws-0-ap-south-1.pooler.supabase.com:5432/postgres
```

**Special characters in password:** URL-encode them: `@`→`%40`, `#`→`%23`, `/`→`%2F`, `%`→`%25`. Or reset password to alphanumeric only in **Project Settings → Database**.

### 4. Done

You don't need Supabase API keys, Auth, or Storage. App only uses the database. RLS is enabled by migrations (blocks public data API).

---

## Local PostgreSQL

### 1. Install

| System  | Installation                                                                                                             |
| ------- | ------------------------------------------------------------------------------------------------------------------------ |
| Windows | Download from [postgresql.org/download/windows](https://www.postgresql.org/download/windows/). Keep defaults, set password. Port: `5432`. |
| macOS   | [Postgres.app](https://postgresapp.com) → **Initialize** OR `brew install postgresql@17 && brew services start postgresql@17` |
| Linux   | `sudo apt install postgresql` then `sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'postgres';"`                |

### 2. Create database

**Windows:** Open **SQL Shell (psql)** → Press Enter for defaults → Enter password → Run:
```sql
CREATE DATABASE smm_portal;
```

**macOS/Linux:**
```bash
createdb -U postgres smm_portal
```

**Or use pgAdmin:** Right-click **Databases** → **Create** → **Database** → Name: `smm_portal`

### 3. Add to `.env`

```env
DATABASE_URL=postgresql://postgres:<password>@127.0.0.1:5432/smm_portal
DATABASE_MIGRATE_URL=
```

Leave `DATABASE_MIGRATE_URL` empty (uses `DATABASE_URL` for migrations).

---

## Verify

```bash
pnpm prestart
```

Success output:
```
Migrated:  20261215_185441_initial
Migrated:  20261215_190000_enable_rls
```

**Problems?** See [troubleshooting.md](troubleshooting.md). **Tables reference:** [database.md](database.md).
