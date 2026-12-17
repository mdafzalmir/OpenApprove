# Database reference

What the PostgreSQL database looks like, with sample rows. For connecting a database, see [database-setup.md](database-setup.md).

Payload creates and manages these tables through migrations in `src/migrations/`. Do not change table structure by hand: edit the collection in `src/collections/` and follow [Changing collections](#changing-collections-developers).

## Changing collections (developers)

These Payload commands are not in `package.json` on purpose (it keeps only what non-developers need). Run them with `pnpm exec`:

| Step | Command |
|---|---|
| Refresh `src/payload-types.ts` | `pnpm exec payload generate:types` |
| Create a migration from your changes | `pnpm exec cross-env PAYLOAD_MIGRATING=true payload migrate:create <name>` |
| Apply it | `pnpm prestart -- --no-seed` |
| Refresh the admin import map (new custom admin components) | `pnpm exec payload generate:importmap` |
| Format code | `pnpm exec prettier --write .` |

`PAYLOAD_MIGRATING=true` makes the command use `DATABASE_MIGRATE_URL` (the direct connection) instead of the pooler.

## How the tables connect

```mermaid
erDiagram
  packages ||--o{ clients : "assigned to"
  packages ||--o{ packages_services : "lists"
  clients ||--o| users : "has one client login"
  clients ||--o{ posts : "owns"
  clients ||--o{ asset_requests : "owns"
  clients ||--o{ media : "owns"
  clients ||--o{ documents : "owns"
  clients ||--o{ tasks : "owns"
  clients ||--o{ monthly_metrics : "one row per month"
  clients ||--o{ activity_updates : "audit feed"
  posts ||--o{ post_comments : "thread"
  posts ||--o{ posts_platforms : "instagram / facebook"
  posts ||--o{ posts_rels : "creatives"
  posts_rels }o--|| media : "points to"
  asset_requests ||--o{ media : "files answering it"
  users ||--o{ post_comments : "writes"
```

## Tables

| Table               | One row is                                               | Key columns                                                                                     |
| ------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `settings`          | Your agency's white-label settings (always 1 row)        | `agency_name`, `contact_whats_app`, `default_instructions`                                      |
| `packages`          | A plan you sell                                          | `name`, `deliverables_reel`, `deliverables_post`, `deliverables_carousel`, `deliverables_story` |
| `packages_services` | One line in a package's service list                     | `_parent_id` → packages, `label`                                                                |
| `clients`           | A business you manage                                    | `name`, `package_id`, `status`, `start_date`, `meta_access_token_encrypted`                     |
| `users`             | A login (staff or client)                                | `email`, `role`, `client_id`, `hash`, `salt`                                                    |
| `users_sessions`    | An active login session                                  | `_parent_id` → users, `expires_at`                                                              |
| `posts`             | A calendar item / creative                               | `client_id`, `title`, `date`, `type`, `status`, `caption`                                       |
| `posts_platforms`   | A platform a post goes to                                | `parent_id` → posts, `value`                                                                    |
| `posts_rels`        | A creative attached to a post                            | `parent_id` → posts, `media_id`                                                                 |
| `post_comments`     | A comment on a post                                      | `post_id`, `author_role`, `body`                                                                |
| `asset_requests`    | A "please send us…" request                              | `client_id`, `title`, `due_date`, `status`                                                      |
| `media`             | An image or video file in R2                             | `client_id`, `category`, `asset_request_id`, `filename`, `url`                                  |
| `documents`         | A contract or report file in R2                          | `client_id`, `title`, `filename`, `url`                                                         |
| `tasks`             | A to-do                                                  | `client_id`, `title`, `owner`, `status`                                                         |
| `monthly_metrics`   | One client's numbers for one month                       | `client_id`, `month`, `reach`, `views`, `engagement`                                            |
| `activity_updates`  | One audit-trail entry (written automatically)            | `client_id`, `action`, `message`                                                                |
| `payload_*`         | Payload internals (migrations, admin preferences, locks) |                                                                                                 |

Every table has `id` (auto number), `created_at` and `updated_at`.

## Allowed values

| Column                         | Values                                                                                      |
| ------------------------------ | ------------------------------------------------------------------------------------------- |
| `users.role`                   | `staff`, `client`                                                                           |
| `clients.status`               | `Active`, `Onboarding`, `Paused`                                                            |
| `posts.type`                   | `Reel`, `Post`, `Carousel`, `Story`                                                         |
| `posts.status`                 | `Planned`, `Draft`, `In review`, `Approved`, `Revision requested`, `Scheduled`, `Published` |
| `posts_platforms.value`        | `instagram`, `facebook`                                                                     |
| `asset_requests.status`        | `Open`, `Fulfilled`                                                                         |
| `tasks.owner` / `tasks.status` | `agency`, `client` / `To do`, `Done`                                                        |
| `media.category`               | `client_asset`, `approval_creative`                                                         |
| `monthly_metrics.source`       | `manual`, `meta`, `demo`                                                                    |

## Sample data

Rows marked **seeded** are exactly what `pnpm seed` creates (examples assume you ran it on 15 Dec 2026). Other rows show what the app stores once you use it.

> **Dates:** a day is stored as midnight India time, written in UTC. 17 Dec 2026 is stored as `2026-12-16 18:30:00+00`. The app converts it back for display.

### `settings` (seeded)

| id  | agency_name | tagline                | contact_whats_app | default_instructions                                   |
| --- | ----------- | ---------------------- | ----------------- | ------------------------------------------------------ |
| 1   | Demo Agency | Client approval portal | 910000000000      | Please review the creative and approve or share edits. |

### `packages` (seeded)

| id  | name       | sort_order | deliverables_reel | deliverables_post | deliverables_carousel | deliverables_story |
| --- | ---------- | ---------- | ----------------- | ----------------- | --------------------- | ------------------ |
| 1   | Foundation | 0          | 2                 | 4                 | 2                     | 0                  |
| 2   | Elevate    | 1          | 4                 | 5                 | 3                     | 8                  |
| 3   | Scale      | 2          | 8                 | 8                 | 4                     | 12                 |

### `packages_services` (seeded, first rows)

| _parent_id | _order | label                    |
| ---------- | ------ | ------------------------ |
| 1          | 1      | Content calendar         |
| 1          | 2      | Caption writing          |
| 1          | 3      | Basic hashtag research   |
| 2          | 1      | Everything in Foundation |

### `clients` (seeded)

| id  | name              | business         | email                        | package_id | status     | start_date             | meta_token_hint |
| --- | ----------------- | ---------------- | ---------------------------- | ---------- | ---------- | ---------------------- | --------------- |
| 1   | Acme Cafe         | Specialty coffee | client.acme@example.com      | 1          | Active     | 2026-12-14 18:30:00+00 | NULL            |
| 2   | Bloom Studio      | Florist          | client.bloom@example.com     | 2          | Active     | 2026-12-14 18:30:00+00 | NULL            |
| 3   | Northwind Fitness | Gym              | client.northwind@example.com | 3          | Onboarding | 2026-12-14 18:30:00+00 | NULL            |

After a Meta token is saved, `meta_token_hint` looks like `••••a1b2` and `meta_access_token_encrypted` like `v1.<iv>.<tag>.<ciphertext>`, unreadable without `ENCRYPTION_KEY`. The `meta_access_token` column is always empty by design.

### `users` (seeded)

| id  | email                        | name              | role   | client_id | hash / salt                |
| --- | ---------------------------- | ----------------- | ------ | --------- | -------------------------- |
| 1   | staff@example.com            | Sam (Staff)       | staff  | NULL      | (hashed, never plain text) |
| 2   | client.acme@example.com      | Acme Cafe         | client | 1         | (hashed)                   |
| 3   | client.bloom@example.com     | Bloom Studio      | client | 2         | (hashed)                   |
| 4   | client.northwind@example.com | Northwind Fitness | client | 3         | (hashed)                   |

`client_id` is unique, which enforces one login per client.

### `activity_updates` (seeded automatically by hooks)

| id  | client_id | actor_role | action         | message                            |
| --- | --------- | ---------- | -------------- | ---------------------------------- |
| 1   | 1         | system     | client.created | Client Acme Cafe was added         |
| 2   | 2         | system     | client.created | Client Bloom Studio was added      |
| 3   | 3         | system     | client.created | Client Northwind Fitness was added |

### `posts` (example)

| id  | client_id | title       | date                   | type | status    | caption                       |
| --- | --------- | ----------- | ---------------------- | ---- | --------- | ----------------------------- |
| 1   | 1         | Reel 1 of 2 | 2026-12-15 18:30:00+00 | Reel | In review | Your morning ritual, upgraded |
| 2   | 1         | Post 1 of 4 | 2026-12-17 18:30:00+00 | Post | Planned   | NULL                          |

### `posts_platforms` (example)

| id  | parent_id | order | value     |
| --- | --------- | ----- | --------- |
| 1   | 1         | 1     | instagram |
| 2   | 1         | 2     | facebook  |

### `post_comments` (example)

| id  | post_id | client_id | author_id | author_role | body                                   |
| --- | ------- | --------- | --------- | ----------- | -------------------------------------- |
| 1   | 1       | 1         | 2         | client      | Love it! Can the logo be a bit bigger? |
| 2   | 1       | 1         | 1         | staff       | Done, updated version uploaded.        |

### `asset_requests` (example)

| id  | client_id | title           | due_date               | status | instructions                                             |
| --- | --------- | --------------- | ---------------------- | ------ | -------------------------------------------------------- |
| 1   | 1         | New menu photos | 2026-12-16 18:30:00+00 | Open   | 5 to 10 photos of the winter menu, natural light please. |

### `media` (example)

| id  | client_id | category     | asset_request_id | uploaded_by_role | prefix  | filename                        | mime_type  | filesize | url                                                             |
| --- | --------- | ------------ | ---------------- | ---------------- | ------- | ------------------------------- | ---------- | -------- | --------------------------------------------------------------- |
| 1   | 1         | client_asset | 1                | client           | media/1 | 20261215-k3j9x2m1q8zt-latte.jpg | image/jpeg | 2483112  | https://pub-xxxx.r2.dev/media/1/20261215-k3j9x2m1q8zt-latte.jpg |

### `tasks` (example)

| id  | client_id | title              | due_date               | owner  | status | completed_at           |
| --- | --------- | ------------------ | ---------------------- | ------ | ------ | ---------------------- |
| 1   | 1         | Share brand fonts  | 2026-12-16 18:30:00+00 | client | To do  | NULL                   |
| 2   | 1         | Plan January shoot | 2026-12-16 18:30:00+00 | agency | Done   | 2026-12-15 09:12:44+00 |

### `monthly_metrics` (example)

| id  | client_id | month   | reach | views | engagement | published_count | profile_visits | source |
| --- | --------- | ------- | ----- | ----- | ---------- | --------------- | -------------- | ------ |
| 1   | 1         | 2026-11 | 14200 | 20000 | 1310       | 9               | 640            | manual |
| 2   | 1         | 2026-12 | 16850 | 23400 | 1588       | 6               | 702            | meta   |

Each client can have only one row per month (unique `client_id` + `month`).

## Security built into the database

- **Row Level Security is on for every table**, with no policies. This blocks Supabase's automatic public API, so nobody can read data with the project's public key. The app connects as the table owner, so it is not affected.
- Passwords are stored as salted hashes. Meta tokens are encrypted before they reach the database.
- Every query a client user makes is limited to their own `client_id`, both in Payload's access rules and in the app's repository layer.
- Tables added by future migrations need RLS too; see `src/migrations/20261215_190000_enable_rls.ts`.
