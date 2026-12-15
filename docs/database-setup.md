# Connecting a database

SMM Portal needs PostgreSQL 15 or newer. Pick **one** option:

- [Option A: Supabase](#option-a-supabase-free-cloud-recommended) (free cloud database, also what production uses)
- [Option B: PostgreSQL on your computer](#option-b-postgresql-on-your-computer) (works offline)

When done, go back to the [README](../README.md#5-create-the-tables-and-demo-data) and run `pnpm migrate`.

---

## Option A: Supabase (free cloud, recommended)

### 1. Create the project

1. Sign up at [supabase.com](https://supabase.com) and click **New project**.
2. Fill in:
   - **Name:** `smm-portal` (anything is fine)
   - **Database password:** click **Generate a password**, then **copy it somewhere safe**. You need it in step 3.
   - **Region:** the one closest to your clients (for India: `South Asia (Mumbai)`).
3. Click **Create new project** and wait about 2 minutes.

### 2. Copy the two connection strings

1. Open the project and click **Connect** at the top of the page.
2. Find **Transaction pooler** (port **6543**). Copy the URI. This is your `DATABASE_URL`.
3. Find **Session pooler** (port **5432**). Copy the URI. This is your `DATABASE_MIGRATE_URL`.

Why two? The app uses the transaction pooler because it handles many short connections from serverless hosting. Migrations need the session pooler because they use features the transaction pooler does not support.

### 3. Put them in `.env`

Replace `[YOUR-PASSWORD]` with the password from step 1, and add `?pgbouncer=true` to the end of the 6543 one:

```env
DATABASE_URL=postgresql://postgres.abcdefghijkl:MyPass123@aws-0-ap-south-1.pooler.supabase.com:6543/postgres?pgbouncer=true
DATABASE_MIGRATE_URL=postgresql://postgres.abcdefghijkl:MyPass123@aws-0-ap-south-1.pooler.supabase.com:5432/postgres
```

> **Special characters:** if the password contains `@ : / ? # %` or spaces, URL-encode them. `@` → `%40`, `#` → `%23`, `/` → `%2F`, `%` → `%25`. Easiest fix: reset the password in **Project Settings → Database** to letters and numbers only.

### 4. Nothing else to configure

You do not need Supabase API keys, Auth or Storage. The app only uses the database. Row Level Security is switched on for every table by the migration, which blocks Supabase's public data API.

---

## Option B: PostgreSQL on your computer

### 1. Install PostgreSQL

| System | How |
|---|---|
| Windows | Download the installer from [postgresql.org/download/windows](https://www.postgresql.org/download/windows/). Keep the defaults, set a password for the `postgres` user and remember it. Port stays `5432`. |
| macOS | Install [Postgres.app](https://postgresapp.com) and click **Initialize**, or run `brew install postgresql@17` then `brew services start postgresql@17`. |
| Ubuntu / Debian | `sudo apt install postgresql` then `sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'postgres';"` |

### 2. Create the database

- **Windows:** open **SQL Shell (psql)** from the Start menu, press Enter for each default, type your password, then run:
  ```sql
  CREATE DATABASE smm_portal;
  ```
- **macOS / Linux:**
  ```bash
  createdb -U postgres smm_portal
  ```

You can also use **pgAdmin** (installed with PostgreSQL on Windows): right-click **Databases → Create → Database**, name it `smm_portal`.

### 3. Put it in `.env`

```env
DATABASE_URL=postgresql://postgres:<your-password>@127.0.0.1:5432/smm_portal
DATABASE_MIGRATE_URL=
```

Leave `DATABASE_MIGRATE_URL` empty. `DATABASE_URL` is then used for migrations too.

---

## Check it works

```bash
pnpm migrate
```

You should see:

```
Migrated:  20261215_185441_initial
Migrated:  20261215_190000_enable_rls
```

Problems? See [troubleshooting.md](troubleshooting.md). To see what the tables look like, see [database.md](database.md).
