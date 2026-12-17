# Deploying to Netlify

Netlify's free plan allows commercial use and runs the Next.js app as serverless functions. You need a Supabase database ([database-setup.md](database-setup.md#option-a-supabase-free-cloud-recommended)); a local PostgreSQL will not work from Netlify.

## 1. Push the code to GitHub

Create a repository and push this project. `.env` is git-ignored and must stay that way.

## 2. Create the site

1. Log in at [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project → GitHub**, and pick the repository.
2. Netlify reads `netlify.toml`, which already sets:
   - Build command: `node scripts/setup.mjs --no-seed && pnpm build` (applies migrations, never adds demo data, then `next build`). It is already set in `netlify.toml`.
   - Node 24, pnpm 11
3. Do **not** click Deploy yet.

## 3. Add environment variables

**Site configuration → Environment variables → Add a variable → Add a single variable**, once per row:

| Key                                                                                       | Value                                                                  |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `DATABASE_URL`                                                                            | Supabase Transaction pooler (6543) with `?pgbouncer=true`              |
| `DATABASE_MIGRATE_URL`                                                                    | Supabase Session pooler (5432)                                         |
| `PAYLOAD_SECRET`                                                                          | Same as local, or a new one (new one logs everyone out)                |
| `ENCRYPTION_KEY`                                                                          | **Same as wherever tokens were saved**                                 |
| `NEXT_PUBLIC_SITE_URL`                                                                    | `https://<your-site>.netlify.app` (fill in after the site name exists) |
| `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_URL` | From [cloudflare-r2.md](cloudflare-r2.md)                              |
| `META_GRAPH_VERSION`                                                                      | `v27.0`                                                                |
| `DEMO_MODE`                                                                               | `false` for real clients                                               |

## 4. Deploy

1. **Deploys → Trigger deploy → Deploy site.**
2. The log should show both migrations, then a successful build.
3. Open `https://<your-site>.netlify.app/admin`. If the database is empty, create the first account there; the first account is always staff.

## 5. After the first deploy

- Add your Netlify address to the R2 bucket's CORS `AllowedOrigins` ([cloudflare-r2.md](cloudflare-r2.md#4-add-the-cors-policy)).
- If you change the site name or add a custom domain, update `NEXT_PUBLIC_SITE_URL` and redeploy.
- Every push to the main branch redeploys and applies new migrations automatically.

## Optional: demo data in production

Only for a demo site. From your computer, with `.env` pointing at the production Supabase:

```bash
pnpm seed
```

Then change the demo passwords in `/admin` → Access → Users.
