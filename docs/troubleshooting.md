# Troubleshooting

| Problem                                          | Fix                                                                                                                                                 |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Invalid environment variables: PAYLOAD_SECRET…` | Missing value in `.env`. Compare with `.env.example`. `PAYLOAD_SECRET` needs 32+ characters.                                                       |
| `cannot connect to Postgres … ECONNREFUSED`      | Database not running or wrong `DATABASE_URL`. Local: check PostgreSQL started (port `5432`). Supabase: verify host/password.                       |
| `password authentication failed`                 | Wrong password or unencoded special characters. See [database-setup.md](database-setup.md#3-put-them-in-env).                                      |
| `getaddrinfo ENOTFOUND db.xxxx.supabase.co`      | Used **Direct connection** string. Use **Transaction pooler** (6543) and **Session pooler** (5432).                                                |
| `relation "settings" does not exist`             | Run `pnpm prestart`.                                                                                                                                |
| Migration hangs on Supabase                      | `DATABASE_MIGRATE_URL` must use port **5432** (Session pooler), not 6543.                                                                          |
| Migration uses wrong database locally            | Empty `DATABASE_MIGRATE_URL` in `.env`.                                                                                                             |
| `/login` redirects to `/setup`                   | No users exist. Expected on first run. Create your staff account at `/setup`.                                                                       |
| Can't access `/admin/create-first-user`          | Route removed. Use `/setup` instead (redirects automatically from `/login`).                                                                        |
| `[WARN] Unsupported engine … node`               | Switch to Node 24 LTS or 26.13.1+.                                                                                                                  |
| `EADDRINUSE :3000`                               | Port 3000 in use. Stop the app or run `pnpm dev -p 3001` and set `NEXT_PUBLIC_SITE_URL=http://localhost:3001`.                                     |
| "Too many attempts" on login                     | 5 tries per 15 min per email. Wait or restart dev server.                                                                                          |
| "This account is locked"                         | 10 wrong passwords locks account for 10 min.                                                                                                        |
| Client sees "You don't have access" in `/admin`  | Expected. Clients use `/workspace` only.                                                                                                            |
| Logged out on every restart                      | `PAYLOAD_SECRET` changed. Keep it fixed.                                                                                                            |
| Saved Meta tokens stopped working                | `ENCRYPTION_KEY` changed. Restore old key or re-enter tokens.                                                                                       |
| Upload to R2 fails (CORS error)                  | Bucket CORS origin must exactly match browser URL. See [cloudflare-r2.md](cloudflare-r2.md#4-add-the-cors-policy).                                 |
| Images in `/admin` don't appear in R2            | Missing `R2_*` variable-files saved locally. Set all five `R2_*` vars and restart.                                                                  |
| Fonts fail during `pnpm build`                   | Build downloads Google Fonts. Check internet connection.                                                                                            |
| Password must be 10+ characters                  | Requirement changed to 8+. Clear browser cache or use incognito mode. If persists, run `pnpm build` to regenerate client bundle.                   |

Still stuck? Open an issue with the command you ran and the full error message (remove any passwords first).
