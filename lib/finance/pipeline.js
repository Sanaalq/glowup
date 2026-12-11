// The whole job in one place so the cron route, the `mail:ping` script and the tests all
// exercise the same path. Writes only when verified parsers produced candidates and
// `dry` is false.
import { readInbox, toCandidates } from './inbox.js'
import { mergeTransactions } from './merge.js'
import { readState, writeState } from './supabase.js'

export async function run({ env, dry = false, days = 3, inbox = readInbox }) {
  const user = env.GMAIL_USER
  const pass = (env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '') // app passwords paste with spaces
  if (!user || !pass) throw new Error('GMAIL_USER / GMAIL_APP_PASSWORD not set')

  const emails = await inbox({ user, pass, days })
  const { candidates, skipped } = toCandidates(emails)

  if (!candidates.length || dry) {
    return { ok: true, dry, parsed: candidates.length + skipped.length, candidates, skipped, added: [], written: false }
  }

  let row = await readState(env)
  if (!row) return { ok: false, error: 'no state row yet (open the app once while signed in)', candidates, skipped, added: [], written: false }
  const { userId } = row

  // The row is one jsonb blob, so two writers racing would silently drop one merge. Write with
  // the updated_at we read; on a lost race re-read and merge again into the newer copy.
  let merged
  let updatedAt = null
  for (let attempt = 0; attempt < 3 && !updatedAt; attempt++) {
    merged = mergeTransactions(row.data, candidates)
    if (!merged.added.length) break
    updatedAt = await writeState(env, userId, merged.state, row.updatedAt)
    if (updatedAt) break
    const fresh = await readState(env)
    if (!fresh) return { ok: false, error: 'state row disappeared mid-write', candidates, skipped, added: [], written: false }
    row = fresh
  }
  return {
    ok: true, dry, parsed: candidates.length + skipped.length,
    candidates, skipped: [...skipped, ...merged.skipped], added: merged.added, written: !!updatedAt, updatedAt,
  }
}