// Minimal Supabase REST access. Two reads + one write, so a client library is not worth
// bundling into the function.
//
// Two ways to authenticate, chosen by which env vars exist:
//   1. SUPABASE_SERVICE_ROLE_KEY - bypasses RLS, full DB access.
//   2. SUPABASE_REFRESH_TOKEN    - acts as the owner; RLS limits it to their own row.
// (2) exists because the service key only lives in the Supabase dashboard. Supabase does not
// rotate refresh tokens on use, so one token keeps working until it is explicitly revoked.
const base = (env) => (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')

function rest(env, path) {
  return `${base(env)}/rest/v1/${path}`
}

function anonKey(env) {
  return env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY
}

// A refresh token is exchanged for an access token once per warm function instance.
const cache = { at: null, exp: 0 }

async function ownerToken(env) {
  if (cache.at && Date.now() < cache.exp) return cache.at
  const anon = anonKey(env)
  if (!anon) throw new Error('SUPABASE_ANON_KEY (or VITE_SUPABASE_ANON_KEY) is required with SUPABASE_REFRESH_TOKEN')
  const res = await fetch(`${base(env)}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: { apikey: anon, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: env.SUPABASE_REFRESH_TOKEN }),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok || !body.access_token) {
    throw new Error(`refresh token rejected (${res.status}): ${JSON.stringify(body).slice(0, 160)}`)
  }
  // Refresh a minute early so a token cannot expire mid-request.
  cache.at = body.access_token
  cache.exp = Date.now() + Math.max(60_000, ((body.expires_in ?? 3600) - 60) * 1000)
  return cache.at
}

async function headers(env) {
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  if (key) return { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
  // A signed-in user's own access token (the app's "Sync from email" path): RLS decides
  // what it can touch, exactly like the browser.
  if (env.SUPABASE_ACCESS_TOKEN) {
    return { apikey: anonKey(env), Authorization: `Bearer ${env.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' }
  }
  if (env.SUPABASE_REFRESH_TOKEN) {
    return { apikey: anonKey(env), Authorization: `Bearer ${await ownerToken(env)}`, 'Content-Type': 'application/json' }
  }
  throw new Error('set SUPABASE_SERVICE_ROLE_KEY or SUPABASE_REFRESH_TOKEN: the cron cannot write without one')
}

async function get(env, path) {
  const res = await fetch(rest(env, path), { headers: await headers(env) })
  if (!res.ok) throw new Error(`supabase ${res.status}: ${(await res.text()).slice(0, 200)}`)
  return res.json()
}

// The single user's whole app state jsonb, or null if they never synced.
// shortcut: picks the only row. With more than one user, scope by FINANCE_USER_ID.
export async function readState(env) {
  const rows = await get(env, 'state?select=user_id,data,updated_at&limit=1')
  const row = rows?.[0]
  return row ? { userId: row.user_id, data: row.data, updatedAt: row.updated_at } : null
}

// UPDATE (never upsert: the SPA owns row creation). Bumps updated_at so the SPA adopts it.
// Pass the updated_at you read to make it a compare-and-swap: the filter matches nothing if
// another writer (a cron run, a phone) touched the row in between, so the merge is never lost.
// Returns the new updated_at, or null when nothing matched (row gone, or a lost race).
export async function writeState(env, userId, data, expectUpdatedAt = null) {
  const filter = expectUpdatedAt
    ? `state?user_id=eq.${userId}&updated_at=eq.${encodeURIComponent(expectUpdatedAt)}&select=updated_at`
    : `state?user_id=eq.${userId}&select=updated_at`
  const res = await fetch(rest(env, filter), {
    method: 'PATCH',
    headers: { ...(await headers(env)), Prefer: 'return=representation' },
    body: JSON.stringify({ data, updated_at: new Date().toISOString() }),
  })
  if (!res.ok) throw new Error(`supabase ${res.status}: ${(await res.text()).slice(0, 200)}`)
  const rows = await res.json()
  return rows?.[0]?.updated_at ?? null
}
