// GET /api/cron/gmail — Vercel Cron target (daily, 18:00 UTC = 01:00 WIB).
// Header must be `Authorization: Bearer $CRON_SECRET`; ?dry=1 runs the pipeline and
// returns the parsed candidates without writing.
import { run } from '../../lib/finance/pipeline.js'

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ ok: false, error: 'unauthorized' })
  }
  const dry = new URL(req.url, 'http://x').searchParams.get('dry') === '1'
  try {
    const out = await run({ env: process.env, dry })
    return res.status(out.ok ? 200 : 500).json(out)
  } catch (e) {
    return res.status(500).json({ ok: false, error: e.message })
  }
}

// Hobby plan allows one cron run per day, so this must stay idempotent — the src dedupe
// makes a second run a no-op. Duration is declared in vercel.json.