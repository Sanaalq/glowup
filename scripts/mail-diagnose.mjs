// SMTP 587 needs STARTTLS (a plain connect first), unlike IMAP 993 which is TLS from the start.
import net from 'node:net'
import tls from 'node:tls'
import fs from 'node:fs'

const env = {}
for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
}
const user = env.GMAIL_USER, pass = env.GMAIL_APP_PASSWORD, b64 = (s) => Buffer.from(s).toString('base64')

// --- 1. is port 993 even open? read only the greeting ---
const banner = await new Promise((resolve) => {
  const s = tls.connect({ host: 'imap.gmail.com', port: 993, servername: 'imap.gmail.com' }, () => {})
  let got = ''
  const t = setTimeout(() => { s.destroy(); resolve('TIMEOUT (port 993 blocked or very slow)') }, 20000)
  s.on('data', (d) => { got += d.toString(); clearTimeout(t); s.destroy(); resolve(got.trim().slice(0, 120)) })
  s.on('error', (e) => { clearTimeout(t); resolve('ERR ' + e.message) })
})
console.log('IMAP greeting :', banner)

// --- 2. SMTP 587 STARTTLS then AUTH LOGIN ---
const plain = net.connect({ host: 'smtp.gmail.com', port: 587 })
let step = 0, buf = ''
const done = (msg) => { try { plain.destroy() } catch {} ; console.log('SMTP 587      :', msg) }
plain.setTimeout(25000, () => done('TIMEOUT'))
plain.on('error', (e) => done('ERR ' + e.message))
plain.on('data', (d) => {
  buf += d.toString()
  const lines = buf.split(/\r?\n/).filter(Boolean)
  const last = lines[lines.length - 1] || ''
  if (!/^\d{3} /.test(last)) return
  buf = ''
  const reply = last.slice(0, 80)
  if (step === 0) { step = 1; return plain.write('EHLO glowup.local\r\n') }
  if (step === 1) { step = 2; return plain.write('STARTTLS\r\n') }
  if (step === 2) {
    if (!/^220/.test(reply)) return done('STARTTLS refused: ' + reply)
    step = 3
    const secure = tls.connect({ socket: plain, servername: 'smtp.gmail.com' }, () => secure.write('EHLO glowup.local\r\n'))
    secure.on('error', (e) => done('TLS ERR ' + e.message))
    let sbuf = '', sstep = 0
    secure.on('data', (dd) => {
      sbuf += dd.toString()
      const ls = sbuf.split(/\r?\n/).filter(Boolean)
      const l = ls[ls.length - 1] || ''
      if (!/^\d{3} /.test(l)) return
      sbuf = ''
      if (sstep === 0) { sstep = 1; return secure.write('AUTH LOGIN\r\n') }
      if (sstep === 1) { sstep = 2; return secure.write(b64(user) + '\r\n') }
      if (sstep === 2) { sstep = 3; return secure.write(b64(pass) + '\r\n') }
      if (sstep === 3) {
        try { secure.destroy() } catch {}
        done(/^235/.test(l) ? 'AUTH OK (password valid)' : l.slice(0, 100))
      }
    })
  }
})