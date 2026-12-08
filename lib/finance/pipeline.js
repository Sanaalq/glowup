// The whole job in one place so the cron route, the `mail:ping` script and the tests all
// exercise the same path. Writes only when verified parsers produced candidates and
// `dry` is false.
import { readInbox, toCandidates } from './inbox.js'
import { mergeTransactions } from './merge.js'
import { readTarget, readState, writeState } from './supabase.js'

export async function run({ env, dry = false, days = 3, inbox = readInbox }) {
  const user = env.GMAIL_USER
  const pass = (env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '') // app passwords paste with spaces
  if (!user || !pass) throw new Error('GMAIL_USER / GMAIL_APP_PASSWORD not set')

  const emails = await inbox({ user, pass, days })
  const { candidates, skipped } = toCandidates(emails)

  if (!candidates.length || dry) {
    return { ok: true, dry, parsed: candidates.length + skipped.length, candidates, skipped, added: [], written: false }
  }

  const userId = await readTarget(env)
  if (!userId) return { ok: false, error: 'finance_target has no row', candidates, skipped, added: [], written: false }
  const state = await readState(env, userId)
  if (!state) return { ok: false, error: 'no state row for target user', candidates, skipped, added: [], written: false }

  const merged = mergeTransactions(state, candidates)
  // shortcut: whole-jsonb PATCH is last-write-wins, so a concurrent SPA edit in the same
  // second is lost; merge inside Postgres if that ever bites.
  const updatedAt = merged.added.length ? await writeState(env, userId, merged.state) : null
  return {
    ok: true, dry, parsed: candidates.length + skipped.length,
    candidates, skipped: [...skipped, ...merged.skipped], added: merged.added, written: !!updatedAt, updatedAt,
  }
}