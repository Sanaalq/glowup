// POST /api/finance/sync — the app's "Sync from email" button. Same pipeline as the daily
// cron, authenticated by the signed-in user's access token instead of CRON_SECRET, so the
// user can pull today's bank mail without waiting for 01:00 WIB.
import { run } from '../../lib/finance/pipeline.js'
import { readState } from '../../lib/finance/supabase.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' })
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!token) return res.status(401).json({ ok: false, error: 'unauthorized' })

  const env = { ...process.env, SUPABASE_ACCESS_TOKEN: token }
  try {
    // The token is trusted only if RLS lets it see a state row — no row, no sync.
    if (!(await readState(env))) return res.status(401).json({ ok: false, error: 'signed-in user has no state row' })
    // The button covers a week of not opening the app; the daily cron stays at 3 days.
    const days = Math.min(30, Math.max(1, Number(req.query?.days) || 7))
    const out = await run({ env, days })
    return res.status(out.ok ? 200 : 500).json({
      ok: out.ok, error: out.error, added: out.added, written: out.written, parsed: out.parsed,
    })
  } catch (e) {
    // Bad/expired token and an unreachable Supabase both land here; neither may write.
    return res.status(401).json({ ok: false, error: e.message })
  }
}

// No rate limit: only the owner can call it, and each call is one IMAP read (a few seconds).
// Duration comes from vercel.json functions.maxDuration.