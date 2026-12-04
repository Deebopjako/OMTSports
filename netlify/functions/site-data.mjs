// Netlify Function: stores and serves the Titan Golf Club page edits.
//   GET  /.netlify/functions/site-data?since=<version>  -> public: latest published edits (or {unchanged:true})
//   GET  /.netlify/functions/site-data?check=1          -> admin only: 200 if you are the authorized admin
//   POST /.netlify/functions/site-data                  -> admin only: publish { data: { key: value, ... } }
//
// "Admin" = a logged-in Netlify Identity user whose email is listed in the ADMIN_EMAIL
// environment variable (comma-separated if you want more than one). If ADMIN_EMAIL is not set,
// nobody can publish.
import { getStore } from '@netlify/blobs';
import { getUser, verifyRequestOrigin } from '@netlify/identity';

const PREFIX = 'titanGolfClub_';
const MAX_BYTES = 5_800_000; // Netlify Functions accept request bodies up to ~6 MB

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

// 200 = authorized admin, 401 = not logged in, 403 = logged in but not allowed
async function adminStatus() {
  let user = null;
  try {
    user = await getUser();
  } catch (e) {
    user = null;
  }
  if (!user) return 401;
  const allowed = (process.env.ADMIN_EMAIL || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (!allowed.length) return 403; // fail closed when not configured
  return allowed.includes(String(user.email || '').toLowerCase()) ? 200 : 403;
}

export default async (req) => {
  const url = new URL(req.url);
  const store = getStore({ name: 'titan-site', consistency: 'strong' });

  if (req.method === 'GET') {
    if (url.searchParams.get('check')) {
      const s = await adminStatus();
      return json({ admin: s === 200 }, s);
    }
    const version = await store.get('version');
    if (!version) return json({ empty: true });
    if (url.searchParams.get('since') === version) return json({ unchanged: true, version });
    const snapshot = await store.get('snapshot', { type: 'json' });
    if (!snapshot) return json({ empty: true });
    return json({ version, data: snapshot });
  }

  if (req.method === 'POST') {
    try {
      verifyRequestOrigin(req); // blocks cross-site requests that would ride on your login cookie
    } catch (e) {
      return json({ error: 'Forbidden origin' }, 403);
    }
    const s = await adminStatus();
    if (s !== 200) return json({ error: s === 401 ? 'Not logged in' : 'Not authorized' }, s);

    const raw = await req.text();
    if (raw.length > MAX_BYTES) return json({ error: 'Too much data' }, 413);

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return json({ error: 'Invalid JSON' }, 400);
    }
    if (!parsed || typeof parsed.data !== 'object' || parsed.data === null || Array.isArray(parsed.data)) {
      return json({ error: 'Invalid payload' }, 400);
    }
    const clean = {};
    for (const [k, v] of Object.entries(parsed.data)) {
      if (k.startsWith(PREFIX) && typeof v === 'string') clean[k] = v;
    }

    const version = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await store.setJSON('snapshot', clean);
    await store.set('version', version);
    return json({ version });
  }

  return json({ error: 'Method not allowed' }, 405);
};
