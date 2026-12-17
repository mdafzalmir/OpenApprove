# Meta Graph API (Facebook and Instagram numbers)

The portal reads (never posts) a client's Page and Instagram numbers: reach, views, engagement, published count and profile visits. It needs three values per client, saved in `/admin`:

| Field in `/admin` → Clients → Meta | What it is                                                           |
| ---------------------------------- | -------------------------------------------------------------------- |
| Facebook Page ID                   | The number of the client's Facebook Page                             |
| Instagram User ID                  | The number of the Instagram professional account linked to that Page |
| Page access token                  | A long-lived token that lets the app read that Page                  |

**Optional.** Without a token, staff type monthly numbers by hand. The "Sync Meta now" button arrives in Phase 5; you can save tokens now.

Meta sometimes renames menu items. If a label differs, look for the closest match.

---

## Before you start

- The client's Instagram must be a **Professional account** (Business or Creator) **linked to their Facebook Page**. In the Instagram app: Settings → Account type and tools → Switch to professional account, then link the Page.
- **Your** Facebook profile must be an **admin of the client's Page**, or have full control through Meta Business Suite (Business settings → Accounts → Pages → assign yourself).

## 1. Create a Meta app (once for your agency)

1. Go to [developers.facebook.com](https://developers.facebook.com), log in, and click **My Apps → Create App**.
2. **Use case:** choose **Other**, then app type **Business**.
3. **App name:** `SMM Portal`. **Contact email:** yours. **Business portfolio:** your agency's, if you have one.
4. Click **Create app**.
5. Leave the app in **Development** mode. In development mode the app works for people who have a role on it (you), so **no App Review is needed** to read Pages you manage.

## 2. Get a user token with the right permissions

1. Open the [Graph API Explorer](https://developers.facebook.com/tools/explorer/).
2. On the right, set **Meta App** to `SMM Portal` and **User or Page** to **User Token**.
3. Under **Permissions**, add:
   - `pages_show_list`
   - `pages_read_engagement`
   - `read_insights`
   - `instagram_basic`
   - `instagram_manage_insights`
   - `business_management` (only needed if the Page belongs to a Business portfolio)
4. Click **Generate Access Token**. In the pop-up, **tick the client's Page and its Instagram account**, then continue.

This token lasts about an hour. The next step makes it long-lived.

## 3. Make it long-lived

1. Click the blue **i** next to the token, then **Open in Access Token Tool** (or go to the [Access Token Debugger](https://developers.facebook.com/tools/debug/accesstoken/) and paste it).
2. At the bottom, click **Extend Access Token** and copy the new token. It lasts about 60 days.

## 4. Get the Page ID and the Page access token

1. Back in the Graph API Explorer, paste the long-lived token into the **Access Token** box.
2. Enter this query and click **Submit**:

   ```
   me/accounts?fields=id,name,access_token
   ```

3. Find the client's Page in the result:

   ```json
   { "id": "104857600123456", "name": "Acme Cafe", "access_token": "EAAG...long..." }
   ```

   - `id` → **Facebook Page ID**
   - `access_token` → **Page access token**. A Page token made from a long-lived user token does not expire (it stops working only if your password changes, you lose admin rights, or you remove the app).

## 5. Get the Instagram User ID

Run this query in the Explorer (use the Page ID from step 4):

```
104857600123456?fields=instagram_business_account
```

Result:

```json
{ "instagram_business_account": { "id": "17841400000000000" }, "id": "104857600123456" }
```

`instagram_business_account.id` → **Instagram User ID**. If the field is missing, the Instagram account is not professional or not linked to the Page.

## 6. Check the token

Paste the Page access token into the [Access Token Debugger](https://developers.facebook.com/tools/debug/accesstoken/). It should show **Type: Page**, **Expires: Never**, and the permissions from step 2.

## 7. Save it in the portal

1. `/admin` → Clients → open the client → **Meta (Facebook & Instagram)**.
2. Paste the Page ID, Instagram User ID and Page access token. Click **Save**.
3. "Saved token" now shows `••••` and the last 4 characters. The full token is encrypted with your `ENCRYPTION_KEY` and is never shown again.

Repeat steps 2 to 7 for each client. Step 1 is done once.

## Settings in `.env`

```env
META_GRAPH_VERSION=v27.0   # Graph API version the app calls
DEMO_MODE=true             # "Sync Meta now" shows demo numbers for clients without a token
```

## Good to know

- The app only reads data. It cannot post, comment or message.
- If a token stops working, repeat steps 2 to 4 and paste the new Page token.
- To serve clients whose Pages you do not admin, a "Connect with Facebook" button and Meta App Review are needed. That is planned for later.
