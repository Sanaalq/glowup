// Optional cloud sync. Inert unless both VITE_SUPABASE_* vars are set:
// no client is created, nothing is fetched, every function returns null/[].
import { createClient } from '@supabase/supabase-js'

const URL = import.meta.env.VITE_SUPABASE_URL
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY
export const configured = !!(URL && ANON)

const BUCKET = 'photos'
let sb = null

function client() {
  if (!configured) return null
  // detectSessionInUrl off: a magic-link hash would fight HashRouter. We use 6-digit codes.
  if (!sb) sb = createClient(URL, ANON, { auth: { detectSessionInUrl: false } })
  return sb
}

export async function getUser() {
  if (!configured) return null
  try { return (await client().auth.getSession()).data.session?.user || null } catch { return null }
}

export async function sendCode(email) {
  if (!configured) return {}
  return client().auth.signInWithOtp({ email })
}

export async function verifyCode(email, token) {
  if (!configured) return {}
  return client().auth.verifyOtp({ email, token, type: 'email' })
}

export async function signOut() {
  if (!configured) return
  // local scope: signing out one device must not kick the others out of sync
  try { await client().auth.signOut({ scope: 'local' }) } catch { /* offline: the session clears locally either way */ }
}

// onAuthStateChange holds an internal lock; keep the callback sync and hand work to the next tick.
export function onAuthChange(cb) {
  if (!configured) return () => {}
  const { data } = client().auth.onAuthStateChange((_event, session) => {
    setTimeout(() => cb(session?.user || null), 0)
  })
  return () => data.subscription.unsubscribe()
}

export async function pullState() {
  if (!configured) return null
  const u = await getUser()
  if (!u) return null
  const { data, error } = await client().from('state').select('data, updated_at').eq('user_id', u.id).maybeSingle()
  if (error) throw error
  return data ? { data: data.data, updatedAt: data.updated_at } : null
}

// Returns the server's updated_at, which is what the local sync marker stores.
export async function pushState(state) {
  if (!configured) return null
  const u = await getUser()
  if (!u) return null
  const { data, error } = await client()
    .from('state')
    .upsert({ user_id: u.id, data: state, updated_at: new Date().toISOString() })
    .select('updated_at')
    .single()
  if (error) throw error
  return data.updated_at
}

export async function uploadPhoto(id, blob, meta) {
  if (!configured) return null
  const u = await getUser()
  if (!u) return null
  const { error } = await client().storage.from(BUCKET)
    .upload(`${u.id}/${id}`, blob, { upsert: true, contentType: blob.type || 'image/jpeg', metadata: meta })
  if (error) throw error
  return id
}

// Tag + date ride along as object metadata so another device can rebuild the IndexedDB row;
// updated_at is the fallback when a server does not echo custom metadata back.
export async function listRemotePhotoIds() {
  if (!configured) return []
  const u = await getUser()
  if (!u) return []
  const { data, error } = await client().storage.from(BUCKET).list(u.id, { limit: 1000 })
  if (error) throw error
  return (data || []).filter((f) => f.id && Number.isFinite(Number(f.name)))
    .map((f) => ({ id: Number(f.name), tag: f.metadata?.tag, date: f.metadata?.date || f.updated_at }))
}

export async function downloadPhoto(id) {
  if (!configured) return null
  const u = await getUser()
  if (!u) return null
  const { data, error } = await client().storage.from(BUCKET).download(`${u.id}/${id}`)
  if (error) throw error
  return data
}

export async function removeRemotePhoto(id) {
  if (!configured) return
  const u = await getUser()
  if (!u) return
  try { await client().storage.from(BUCKET).remove([`${u.id}/${id}`]) } catch { /* best effort */ }
}