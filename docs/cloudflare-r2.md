# Cloudflare R2 (file storage)

R2 stores every uploaded image, video and document. Files go straight from the browser to R2, so your hosting never carries the file. The free tier includes 10 GB of storage.

**Optional for local development.** Without R2, files uploaded in `/admin` are saved to your disk. Client uploads in the workspace (Phase 4) need R2.

You will collect five values:

| `.env` variable        | Where it comes from |
| ---------------------- | ------------------- |
| `R2_ACCOUNT_ID`        | Step 1              |
| `R2_BUCKET`            | Step 2              |
| `R2_PUBLIC_URL`        | Step 3              |
| `R2_ACCESS_KEY_ID`     | Step 5              |
| `R2_SECRET_ACCESS_KEY` | Step 5              |

Cloudflare sometimes renames menu items. If a label differs, look for the closest match.

---

## 1. Open R2 and copy your Account ID

1. Sign up or log in at [dash.cloudflare.com](https://dash.cloudflare.com).
2. In the left menu open **Storage & databases → R2 Object Storage** (older dashboards: **R2**). The first time, Cloudflare asks you to enable R2 and add a payment method. The free tier is not charged.
3. On the R2 overview page, copy **Account ID** → `R2_ACCOUNT_ID`.

## 2. Create the bucket

1. Click **Create bucket**.
2. **Name:** `smm-portal` (lowercase, no spaces) → `R2_BUCKET`.
3. **Location:** Automatic. **Default storage class:** Standard.
4. Click **Create bucket**.

## 3. Turn on public access

The app serves files from a public URL. File names include a random 12-character code, so links cannot be guessed.

1. Open the bucket → **Settings**.
2. Under **Public Development URL** (older: **R2.dev subdomain**), click **Enable** and confirm by typing `allow`.
3. Copy the URL shown, like `https://pub-1a2b3c4d5e6f.r2.dev` → `R2_PUBLIC_URL` (no trailing slash).

> For production you can connect your own domain instead under **Custom Domains**, and use that as `R2_PUBLIC_URL`.

## 4. Add the CORS policy

Browsers need permission to upload directly to the bucket.

1. Still in the bucket **Settings**, find **CORS Policy** → **Add CORS policy** (or **Edit**).
2. Paste this, replacing the second origin with your real site address:

```json
[
  {
    "AllowedOrigins": ["http://localhost:3000", "https://your-site.netlify.app"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["Content-Type", "If-None-Match"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

3. Click **Save**.

## 5. Create the API token

1. Go back to the R2 overview page and click **Manage API tokens** (older: **Manage R2 API Tokens**).
2. Click **Create API token** (choose **Account API token** if asked).
3. Fill in:
   - **Token name:** `smm-portal`
   - **Permissions:** **Object Read & Write**
   - **Specify bucket(s):** **Apply to specific buckets only** → `smm-portal`
   - **TTL:** Forever (or a date you will remember to renew)
4. Click **Create API token**.
5. Copy **Access Key ID** → `R2_ACCESS_KEY_ID` and **Secret Access Key** → `R2_SECRET_ACCESS_KEY`. **The secret is shown only once.**

Ignore the "Token value" and the endpoint URL on that page. The app builds the endpoint from your Account ID.

## 6. Put everything in `.env`

```env
R2_ACCOUNT_ID=1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d
R2_BUCKET=smm-portal
R2_ACCESS_KEY_ID=7f3e...
R2_SECRET_ACCESS_KEY=9b1c...
R2_PUBLIC_URL=https://pub-1a2b3c4d5e6f.r2.dev
```

Restart `pnpm dev`. All five must be set, or the app falls back to local disk.

## 7. Test it

1. Open `/admin` → Files → Media → **Create New**.
2. Pick a client, upload a small image and save.
3. The image preview should load from your `r2.dev` address, and the file should appear in the bucket under `media/`.

If the upload fails, check the CORS origin matches the address in your browser exactly (including `http` vs `https` and the port). More in [troubleshooting.md](troubleshooting.md).
