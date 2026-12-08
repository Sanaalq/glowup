// Reads Gmail over IMAP and prints bank notification emails so their exact wording
// can be inspected. Read-only: never marks anything as read, never sends.
//   node scripts/scan-mail.mjs            → 20 most recent bank-ish emails, subjects only
//   node scripts/scan-mail.mjs --full     → plus the full body of each
//   node scripts/scan-mail.mjs --from bca → filter by sender
import { ImapFlow } from 'imapflow'
import fs from 'node:fs'

const env = {}
for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
}
if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) {
  console.error('GMAIL_USER / GMAIL_APP_PASSWORD kosong di .env.local — isi dulu.')
  process.exit(1)
}

const full = process.argv.includes('--full')
const fromArg = process.argv.indexOf('--from')
const fromFilter = fromArg > -1 ? process.argv[fromArg + 1].toLowerCase() : null

const client = new ImapFlow({
  host: 'imap.gmail.com',
  port: 993,
  secure: true,
  auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD },
  logger: false,
})

await client.connect()
const lock = await client.getMailboxLock('INBOX')
const found = []
try {
  const total = client.mailbox.exists
  const start = Math.max(1, total - 400)
  for await (const msg of client.fetch(`${start}:*`, { envelope: true, source: full })) {
    const subject = msg.envelope?.subject || ''
    const from = (msg.envelope?.from?.[0]?.address || '').toLowerCase()
    const text = `${subject} ${from}`
    const looksBank = /transaksi|transaction|debit|kredit|pembayaran|payment|transfer|mutasi|purchase|pembelian|bsi|bca|shopeepay|blu|byond/i.test(text)
    if (!looksBank) continue
    if (fromFilter && !from.includes(fromFilter)) continue
    found.push({ msg, subject, from, date: msg.envelope?.date })
  }
} finally {
  lock.release()
}
await client.logout()

found.sort((a, b) => new Date(b.date) - new Date(a.date))
console.log(`${found.length} kandidat email transaksi\n`)
for (const f of found.slice(0, 20)) {
  console.log(`--- ${new Date(f.date).toISOString().slice(0, 16)}  ${f.from}`)
  console.log(`    subject: ${f.subject}`)
  if (full) {
    const raw = f.msg.source.toString('utf8')
    // strip headers + html tags so the wording is readable
    const body = raw.split(/\r?\n\r?\n/).slice(1).join('\n\n')
    const text = body
      .replace(/=\r?\n/g, '')                 // quoted-printable soft breaks
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim()
    console.log(`    body   : ${text.slice(0, 900)}\n`)
  }
}
if (!found.length) console.log('Tidak ada email transaksi di 400 email terakhir. Kalau notif email bank belum pernah nyala, nyalakan dulu di aplikasi banknya.')