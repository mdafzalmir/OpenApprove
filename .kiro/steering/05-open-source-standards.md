# Open-Source Standards

## Code

- TypeScript `strict` (plus `noUncheckedIndexedAccess`). No `any`; use `unknown` and narrow.
- Public functions, services, repositories and hooks have a short JSDoc block: what it does, params that are not obvious, what it throws.
- Comments explain _why_, not _what_.
- ESLint (flat config, `eslint-config-next`) + Prettier. `pnpm lint` (runs `tsc --noEmit` then ESLint) must pass before a task is marked done.
- Tests: Vitest for pure logic (services with fake repositories, resilience utilities, date helpers, `makeDefaultCalendar`, crypto). Files `*.test.ts` next to the code. `pnpm test` runs once (no watch).
- All tunables (limits, defaults, time zone, content types, platforms) live in `src/lib/constants/` with JSDoc. Change behavior by editing one constant.

## Neutral branding

- The repository contains **no real company or agency name**. Use "SMM Portal" for the product and "Demo Agency" only inside seed data.
- `LICENSE` is MIT with the copyright holder placeholder `<Your Name>`.

## Repository files

- `README.md`: what it is, screenshots placeholder, features, architecture diagram (Mermaid), tech stack, quick start, env vars, seed + demo logins, deployment (Netlify), R2 + Meta setup links, scripts table, project structure, contributing link, license.
- `docs/`: `architecture.md`, `adr/` (one file per key decision), `cloudflare-r2.md`, `meta-graph-api.md`, `deployment-netlify.md`.
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` (Contributor Covenant), `SECURITY.md`, `.github/ISSUE_TEMPLATE/`, `.github/pull_request_template.md`.
- No CI workflows and no git hooks (project decision).

## Environment

- `.env.example` documents every variable; `.env` is git-ignored.
- `src/lib/env.ts` validates env with zod and fails fast with a readable message.

## Seeding

- `pnpm seed` creates: Settings, 3 packages, 1 staff user, 3 demo clients (one per package) each with one client user, a 30-day seeded calendar, posts in mixed statuses, asset requests, tasks, comments, monthly metrics. Uploads generated SVG placeholders to R2 only if R2 is configured.
- Idempotent (skips existing records by unique email/slug). `pnpm seed --reset` wipes demo data first.
- Demo logins are printed at the end and documented in the README.

## Dependencies

- Use the latest stable versions compatible with Payload's peer ranges. Pin exact versions for `payload` and `@payloadcms/*` (they must match each other).
- Prefer zero-dependency solutions for small utilities (debounce, throttle, rate limiter, crypto).

## Git

- Conventional, descriptive commit messages are encouraged but not enforced.
