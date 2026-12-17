# Resilience & Security Rules

## Roles (RBAC)

| Capability                                                               | staff | client                                   |
| ------------------------------------------------------------------------ | ----- | ---------------------------------------- |
| `/admin`                                                                 | yes   | no (redirected to `/workspace`)          |
| See all clients                                                          | yes   | only own client                          |
| Create/edit/delete posts, requests, tasks, documents, packages, settings | yes   | no                                       |
| Approve / ask for changes on a post                                      | yes   | own posts in `In review` only            |
| Comment on a post                                                        | yes   | own posts                                |
| Upload media (create)                                                    | yes   | own client only, `client_asset` category |
| Update / delete media or documents                                       | yes   | **never**                                |
| Download documents / media                                               | yes   | own client                               |
| Mark own tasks (`owner = client`) done                                   | yes   | yes                                      |
| Enter monthly metrics, Sync Meta                                         | yes   | no                                       |

Enforcement happens in **both** Payload `access` functions and the repository scope (see 03). UI hiding is cosmetic only.

## Sessions

- Payload built-in auth, HTTP-only `payload-token` cookie, `SameSite=Lax`, `Secure` in production.
- `tokenExpiration` 30 days; the workspace refreshes the token at most once per 24h while the app is open.
- `role` is saved to the JWT only so `proxy.ts` can redirect clients away from `/admin` early. This decode is unverified and is UX only; real enforcement is `Users.access.admin`.
- Client accounts: one user per client. Staff sets a temporary password; it is shown once.

## Rate limiting (server, in-memory sliding window)

Implementation: `src/lib/resilience/rate-limiter.ts` behind a `RateLimiter` interface (swap for Upstash later without touching callers). In-memory is per server instance; document this limitation.

| Policy                                  | Limit      | Key        |
| --------------------------------------- | ---------- | ---------- |
| `login`                                 | 5 / 15 min | ip + email |
| `presign`                               | 30 / 1 min | user id    |
| `feedback` (approve, changes, comments) | 10 / 1 min | user id    |
| `metaSync`                              | 1 / 5 min  | client id  |

All limits are constants in `src/lib/constants/rate-limits.ts`.

## Debounce & throttle (client)

- `useDebouncedValue` / `useDebouncedCallback` (300ms search, 800ms draft autosave, 400ms validation).
- `useThrottle` (1500ms) on Approve, Ask for changes, Mark Scheduled/Published, Sync Meta, upload start. Buttons also show a pending state and are disabled while the action runs.

## Uploads (Cloudflare R2)

- Public bucket (`R2_PUBLIC_URL`), objects keyed `<collection>/<clientId>/<timestamp>-<random>-<slug>.<ext>`; keys are unguessable.
- Flow: `POST /portal-api/uploads/presign` (auth + rate limit + zod: mime allow-list, size <= `UPLOAD_MAX_BYTES` = 100 MB) → browser `PUT` directly to R2 with signed `Content-Type` and `Content-Length` → Server Action `finalizeUpload` verifies the object via `HeadObject` (exists, size, type, key prefix matches tenant) and creates the doc. If finalize fails or the user cancels, `abortUpload` deletes the object immediately.
- Presigned URLs expire in 5 minutes. Never return R2 credentials to the browser.
- R2 CORS allows only the site origin, methods `PUT, GET, HEAD`, header `Content-Type` and `If-None-Match`.

## Secrets

- Meta access tokens are encrypted with AES-256-GCM (`ENCRYPTION_KEY`, 32 bytes base64), random 12-byte IV, auth tag, and the client id as additional authenticated data so a ciphertext cannot be moved to another client. Stored format `v1.<iv>.<tag>.<ciphertext>` (base64url).
- The plain token field is write-only: a hook encrypts it and clears it before saving. Only a hint (`…last4`) is ever readable.
- All secrets come from env; `.env.example` lists every variable with a comment. `src/lib/env.ts` validates env with zod at startup.

## Input validation

- Every controller validates with zod. IDs are validated as numbers/strings matching Payload's id type. Strings are trimmed and length-capped.
- Never interpolate user input into SQL; use Payload `where` or Drizzle query builder.

## External calls (Meta Graph API)

- Read-only. Version from `META_GRAPH_VERSION` (default `v27.0`).
- `retry()` with 3 attempts and exponential backoff on network/5xx and Meta throttling codes (4, 17, 32, 613). After that, show the error and keep the last stored numbers.
- Demo mode (`DEMO_MODE=true`) uses a deterministic mock client when a client has no token.
