// Dry run of the real pipeline against the real inbox: no writes, prints what it parsed.
//   node scripts/mail-ping.mjs
// Reads .env.local the same way scan-mail.mjs does; values never leave the process.
import fs from 'node:fs'
import { run } from '../lib/finance/pipeline.js'

const env = { ...process.env }
for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m && !env[m[1]]) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '')
}

const out = await run({ env, dry: true })
console.log(JSON.stringify(out, null, 2))
process.exit(out.ok ? 0 : 1)