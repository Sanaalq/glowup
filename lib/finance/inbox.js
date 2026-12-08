// Reads the last N days of a Gmail INBOX over IMAP and turns each message into the
// { from, subject, text, date, messageId } shape the parser registry expects.
import { ImapFlow } from 'imapflow'
import { parseEmail } from './parsers/index.js'

// Strip headers + html so parser regexes see readable wording, not MIME noise.
export function toText(source) {
  const raw = Buffer.isBuffer(source) ? source.toString('utf8') : String(source ?? '')
  const body = raw.split(/\r?\n\r?\n/).slice(1).join('\n\n')
  return body
    .replace(/=\r?\n/g, '') // quoted-printable soft breaks
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

// -> [{ from, subject, text, date, messageId }] for messages in the last `days` days.
export async function readInbox({ user, pass, days = 3, host = 'imap.gmail.com' }) {
  const client = new ImapFlow({
    host, port: 993, secure: true, auth: { user, pass }, logger: false,
  })
  const out = []
  await client.connect()
  const lock = await client.getMailboxLock('INBOX')
  try {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    // SEARCH first so we only download the bodies inside the window, not the whole mailbox.
    const uids = await client.search({ since }, { uid: true })
    for await (const msg of client.fetch(uids, { envelope: true, source: true }, { uid: true })) {
      const date = msg.envelope?.date ? new Date(msg.envelope.date) : null
      if (!date || date < since) continue
      out.push({
        from: msg.envelope?.from?.[0]?.address || '',
        subject: msg.envelope?.subject || '',
        text: toText(msg.source),
        date,
        messageId: msg.envelope?.messageId || '',
      })
    }
  } finally {
    lock.release()
  }
  await client.logout()
  return out
}

// email -> { candidates: [{ src, type, amount, account, category, note, date }], skipped: [{ src, reason }] }
// ONLY a verified parser yields a candidate. Everything else lands in `skipped` with why.
export function toCandidates(emails) {
  const candidates = []
  const skipped = []
  for (const email of emails) {
    const { parser, result, error } = parseEmail(email)
    const src = email.messageId ? `imap:${email.messageId}` : null
    if (!parser) continue // not ours at all; not worth reporting
    if (error) { skipped.push({ src, parser: parser.id, reason: 'parse-error' }); continue }
    if (!result) { skipped.push({ src, parser: parser.id, reason: 'unparsed' }); continue }
    if (!parser.verified) { skipped.push({ src, parser: parser.id, reason: 'unverified-parser' }); continue }
    candidates.push({ src, ...result, account: parser.account })
  }
  return { candidates, skipped }
}