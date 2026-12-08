// Parser registry. A parser is { id, sender, verified, account, parse } where
//   sender   regex tested against the From address
//   verified only verified parsers may WRITE a transaction; unverified ones are reported only
//   account  display name hint matched against state.money.accounts in merge.js
//   parse(email) -> { type, amount, category, note, date } | null
// email = { from, subject, text, date, messageId }
//
// SAFETY: a wrong amount silently corrupts the user's ledger, so a parser stays
// verified:false until a real sample of that bank's email has been read and its exact
// wording confirmed. See api/README-finance.md for the facts still needed per bank.

import { bca } from './bca.js'
import { bsi } from './bsi.js'
import { shopeepay } from './shopeepay.js'
import { generic } from './generic.js'
import { fixture } from './fixture.js'

// Order matters: specific senders first, generic last.
export const parsers = [fixture, bca, bsi, shopeepay, generic]

export const senderOf = (from) => {
  const m = /<([^>]+)>/.exec(String(from ?? ''))
  return (m ? m[1] : String(from ?? '')).trim().toLowerCase()
}

// First parser whose sender regex matches, or null.
export function matchParser(from) {
  const addr = senderOf(from)
  return parsers.find((p) => p.sender.test(addr)) ?? null
}

// -> { parser, result } | { parser: null } | { parser, error }
// A thrown parse() is caught here so one bad email cannot abort the whole run.
export function parseEmail(email) {
  const parser = matchParser(email.from)
  if (!parser) return { parser: null }
  try {
    return { parser, result: parser.parse(email) }
  } catch (e) {
    return { parser, error: e.message }
  }
}