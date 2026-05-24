# TimeOS — Cloudflare Worker Setup

## What this is
A tiny Cloudflare Worker that acts as a REST API for the TimeOS scheduler.
Data is stored in **Cloudflare KV** (free tier: 100k reads/day, 1k writes/day — more than enough for a personal scheduler).

---

## Step-by-step deployment (10 minutes)

### 1. Install Wrangler CLI
```bash
npm install -g wrangler
wrangler login
```

### 2. Create a KV Namespace
```bash
wrangler kv namespace create TIMEOS_KV
```
Copy the `id` it prints and paste it into `wrangler.toml` replacing `REPLACE_WITH_YOUR_KV_NAMESPACE_ID`.

### 3. Set your secret API key
Pick any random string as your API key (e.g. `timeos_abc123xyz`):
```bash
wrangler secret put API_KEY
# paste your chosen key when prompted
```

### 4. Deploy
```bash
wrangler deploy
```
Wrangler will print your Worker URL, e.g.:
```
https://timeos-worker.YOUR-SUBDOMAIN.workers.dev
```

---

## API Reference

| Method   | URL          | Body               | Description              |
|----------|--------------|--------------------|--------------------------|
| GET      | /api/data    | —                  | Fetch all scheduler data |
| POST     | /api/data    | `{events,bin,categories}` | Save all data   |
| DELETE   | /api/data    | —                  | Wipe all data            |
| GET      | /api/ping    | —                  | Health check             |

All requests need the header: `X-Api-Key: <your key>`

---

## Connecting the TimeOS HTML app

In the app, click the sync pill (top-right) → paste:
- **Worker URL**: `https://timeos-worker.YOUR-SUBDOMAIN.workers.dev`
- **API Key**: the key you set in step 3

Then click **Test → Save & Push**.

---

## Optional: Connect to MongoDB Atlas
If you want Atlas as a backup/mirror, add this to `worker.js` inside the POST handler after the KV write:

```js
// Mirror to Atlas via fetch (using your own backend or MongoDB driver HTTP wrapper)
await fetch(env.ATLAS_ENDPOINT, {
  method: 'POST',
  headers: { 'api-key': env.ATLAS_KEY, 'Content-Type': 'application/json' },
  body: payload,
});
```
