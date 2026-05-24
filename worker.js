/**
 * TimeOS — Cloudflare Worker
 * REST API backed by Cloudflare KV
 *
 * Routes:
 *   GET  /api/data          → fetch all scheduler data
 *   POST /api/data          → upsert all scheduler data
 *   DELETE /api/data        → wipe all data
 *
 * Deploy steps (see README.md)
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Api-Key',
};

const KV_KEY = 'timeos_user_default';

export default {
  async fetch(request, env) {
    // ── CORS preflight ──────────────────────────────────────────────
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS });
    }

    const url = new URL(request.url);

    // ── Auth check (simple API key) ─────────────────────────────────
    const apiKey = request.headers.get('X-Api-Key');
    if (!env.API_KEY || apiKey !== env.API_KEY) {
      return json({ error: 'Unauthorized' }, 401);
    }

    // ── Routes ──────────────────────────────────────────────────────
    if (url.pathname === '/api/data') {

      // GET — pull data
      if (request.method === 'GET') {
        const raw = await env.TIMEOS_KV.get(KV_KEY);
        if (!raw) return json({ events: {}, bin: [], categories: [] }, 200);
        return new Response(raw, {
          status: 200,
          headers: { ...CORS, 'Content-Type': 'application/json' },
        });
      }

      // POST — push data (full upsert)
      if (request.method === 'POST') {
        let body;
        try { body = await request.json(); }
        catch { return json({ error: 'Invalid JSON' }, 400); }
        const payload = JSON.stringify({
          events:     body.events     || {},
          bin:        body.bin        || [],
          categories: body.categories || [],
          updatedAt:  new Date().toISOString(),
        });
        await env.TIMEOS_KV.put(KV_KEY, payload);
        return json({ ok: true, updatedAt: JSON.parse(payload).updatedAt }, 200);
      }

      // DELETE — wipe
      if (request.method === 'DELETE') {
        await env.TIMEOS_KV.delete(KV_KEY);
        return json({ ok: true, message: 'Data cleared' }, 200);
      }
    }

    // ── Health check ────────────────────────────────────────────────
    if (url.pathname === '/api/ping') {
      return json({ ok: true, service: 'TimeOS Worker', ts: new Date().toISOString() }, 200);
    }

    return json({ error: 'Not found' }, 404);
  },
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}
