// Minimal Supabase REST access with the service_role key. Two reads + one write, so a
// client library is not worth bundling into the function.
const base = (env) => (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')

function rest(env, path) {
  return `${base(env)}/rest/v1/${path}`
}

function headers(env) {
  const key = env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set: the cron cannot write without it')
  return { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }
}

async function get(env, path) {
  const res = await fetch(rest(env, path), { headers: headers(env) })
  if (!res.ok) throw new Error(`supabase ${res.status}: ${(await res.text()).slice(0, 200)}`)
  return res.json()
}

// The single user's whole app state jsonb, or null if they never synced.
// shortcut: picks the only row. With more than one user, scope by FINANCE_USER_ID.
export async function readState(env) {
  const rows = await get(env, 'state?select=user_id,data&limit=1')
  const row = rows?.[0]
  return row ? { userId: row.user_id, data: row.data } : null
}

// UPDATE (never upsert: the SPA owns row creation). Bumps updated_at so the SPA adopts it.
// Returns the new updated_at, or null if no row matched.
export async function writeState(env, userId, data) {
  const res = await fetch(rest(env, `state?user_id=eq.${userId}&select=updated_at`), {
    method: 'PATCH',
    headers: { ...headers(env), Prefer: 'return=representation' },
    body: JSON.stringify({ data, updated_at: new Date().toISOString() }),
  })
  if (!res.ok) throw new Error(`supabase ${res.status}: ${(await res.text()).slice(0, 200)}`)
  const rows = await res.json()
  return rows?.[0]?.updated_at ?? null
}