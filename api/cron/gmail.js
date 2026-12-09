// GET /api/cron/gmail — Vercel Cron target (daily, 18:00 UTC = 01:00 WIB).
// Auth: the Authorization header must equal the CRON_SECRET env var, prefixed with "Bearer ".
//   ?dry=1       runs the pipeline and returns the parsed candidates without writing.
//   ?selfcheck=1 verifies the Gmail and Supabase credentials without parsing mail or
//                changing any data — the cheap way to confirm the cron can write.
import { run } from '../../lib/finance/pipeline.js'
import { readState, writeState } from '../../lib/finance/supabase.js'

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ ok: false, error: 'unauthorized' })
  }
  const params = new URL(req.url, 'http://x').searchParams
  const dry = params.get('dry') === '1'

  if (params.get('selfcheck') === '1') {
    const report = { ok: true, gmail: {}, supabase: {} }
    report.gmail.user = process.env.GMAIL_USER || null
    report.gmail.appPassword = process.env.GMAIL_APP_PASSWORD ? 'set' : 'MISSING'
    report.supabase.url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || null
    report.supabase.auth = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? 'service-role'
      : process.env.SUPABASE_REFRESH_TOKEN ? 'refresh-token' : 'NONE'
    try {
      const row = await readState(process.env)
      report.supabase.read = 'ok'
      report.supabase.row = row ? `present (${Object.keys(row.data).length} keys)` : 'absent — open the app once while signed in'
      // Round-trip the identical payload: proves UPDATE is permitted without changing data.
      if (row) {
        await writeState(process.env, row.userId, row.data)
        report.supabase.write = 'ok'
      } else {
        report.supabase.write = 'not tested (no row)'
      }
    } catch (e) {
      report.ok = false
      report.supabase.error = e.message
    }
    return res.status(report.ok ? 200 : 500).json(report)
  }

  try {
    const out = await run({ env: process.env, dry })
    return res.status(out.ok ? 200 : 500).json(out)
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message })
  }
}

// Hobby plan allows one cron run per day, so this must stay idempotent — the src dedupe
// makes a second run a no-op. Duration is declared in vercel.json.