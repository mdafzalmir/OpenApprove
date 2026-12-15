# Troubleshooting

| Problem | Fix |
|---|---|
| `Invalid environment variables: PAYLOAD_SECRET…` | A value is missing in `.env`. Compare with `.env.example`. `PAYLOAD_SECRET` needs 32+ characters. |
| `cannot connect to Postgres … ECONNREFUSED` | The database is not running or `DATABASE_URL` is wrong. Local: check PostgreSQL is started and the port is `5432`. Supabase: check host and password. |
| `password authentication failed` | Wrong password, or a special character not URL-encoded. See [database-setup.md](database-setup.md#3-put-them-in-env). |
| `getaddrinfo ENOTFOUND db.xxxx.supabase.co` | You copied the **Direct connection** string. Use the **Transaction pooler** and **Session pooler** strings instead. |
| `relation "settings" does not exist` | Run `pnpm migrate`. |
| Migration hangs or fails on Supabase | `DATABASE_MIGRATE_URL` must use port **5432** (Session pooler), not 6543. |
| Migration uses the wrong database locally | Empty `DATABASE_MIGRATE_URL` in `.env`; the sample value from `.env.example` is not a real address. |
| `[WARN] Unsupported engine … node` | Switch to Node 24 LTS or Node 26.13.1+. |
| `EADDRINUSE :3000` | Another program uses port 3000. Stop it, or run `pnpm dev -p 3001` and set `NEXT_PUBLIC_SITE_URL=http://localhost:3001`. |
| "Too many attempts" on login | 5 tries per 15 minutes per email. Wait, or restart the dev server to clear the counter. |
| "This account is locked for a few minutes" | 10 wrong passwords in a row lock the account for 10 minutes. |
| Client sees "You don't have access" in `/admin` | Expected. Clients only use `/workspace`. |
| Logged out on every restart | `PAYLOAD_SECRET` changed. Keep it fixed. |
| Saved Meta tokens stopped working | `ENCRYPTION_KEY` changed. Restore the old key or paste the tokens again. |
| Upload to R2 fails with a CORS error | The origin in the bucket's CORS policy must match your browser address exactly. See [cloudflare-r2.md](cloudflare-r2.md#4-add-the-cors-policy). |
| Images uploaded in `/admin` don't appear in R2 | One of the five `R2_*` variables is empty, so files went to local disk. Set all five and restart. |
| Fonts fail to load during `pnpm build` | The build downloads Google Fonts once. Check your internet connection. |

Still stuck? Open an issue with the command you ran and the full error message (remove any passwords first).
