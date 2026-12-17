# Layered Backend Architecture

All server code lives in `src/server/`. UI code (React components, pages, route handlers, server actions) must **never** call `getPayload()`, Drizzle, or the AWS SDK directly.

```
UI (RSC pages, client components, src/hooks)
  │  reads: import { getXxx } from '@/server/controllers/<domain>/<domain>.queries'
  │  writes: import { doXxx } from '@/server/controllers/<domain>/<domain>.actions'  ('use server')
  ▼
Controllers   src/server/controllers/<domain>/
  - parse + validate input with zod (schemas in <domain>.schemas.ts)
  - resolve session (requireSession / requireStaff), apply rate limits
  - call ONE service method, map errors to ActionResult
  ▼
Services      src/server/services/<Name>Service.ts
  - pure business rules, no HTTP, no cookies, no Payload imports
  - receive a RequestContext and repositories via constructor
  ▼
Repositories  src/server/repositories/<Name>Repository.ts
  - the only layer that talks to Payload Local API / Drizzle / R2
  - every method takes RequestContext and enforces tenant scoping
  ▼
Modules       src/server/modules/
  - container.ts wires repositories + services per request (factory functions, no DI library)
```

## Rules

1. **Route handlers** (`src/app/**/route.ts`) are thin: call a controller function and return its `Response`. Custom routes live under `/portal-api/*` so they never collide with Payload's `/api/*`.
2. **Server Actions** return `ActionResult<T>` (`{ ok: true, data } | { ok: false, error: { code, message, fieldErrors? } }`). Never throw to the client.
3. **Queries** (`*.queries.ts`) start with `import 'server-only'` and return plain serializable DTOs, never raw Payload docs.
4. **RequestContext** = `{ user, role, clientId | null, payload }`. Built once per request in `src/server/modules/context.ts` (cached with React `cache()`).
5. **Tenant isolation**:
   - Payload collection `access` functions protect `/api` REST, GraphQL and `/admin`.
   - Repositories additionally scope every query: for `role === 'client'` they force `where.client = ctx.clientId` and reject any id outside it. Staff may pass an explicit `clientId`.
   - Repositories call the Local API with `overrideAccess: true` **only after** applying their own scope, and always pass `user: ctx.user` so hooks know the actor.
6. **Services own workflows** that cross collections (client onboarding, approvals, asset fulfilment, Meta sync). A client action that changes a post status goes through `ApprovalWorkflowService`, which whitelists the allowed transition.
7. **Audit trail** is written by Payload collection hooks (`afterChange`/`afterDelete`) so `/admin` edits are captured too. Services do not write `activity-updates` directly.
8. **R2 cleanup**: deleting a `media`/`documents` doc deletes the object (storage plugin). Removing media from a post deletes the orphaned media docs (Posts `afterChange` hook). Failed/aborted direct uploads are deleted immediately by `AssetVaultService.abortUpload`.
9. **Errors**: services throw typed `AppError` subclasses from `src/server/errors.ts` (`NotFoundError`, `ForbiddenError`, `ValidationError`, `RateLimitError`, `ConflictError`). Controllers map them; unknown errors are logged server-side and returned as a generic message.
10. **Types**: Payload types are generated into `src/payload-types.ts` (`pnpm exec payload generate:types`). DTOs live in `src/server/dto/`.
11. **Secrets** are decrypted only inside repositories (`ClientRepository.getMetaCredentials`) and never leave the server layer.

## Naming

- Files: `PascalCase` for classes (`PostRepository.ts`), `kebab-case` for everything else.
- One class per file. Export factory `createXxx(deps)` when a class is not needed.
