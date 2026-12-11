import { describe, it, expect } from 'vitest'

process.env.FINANCE_ALLOW_FIXTURE = '1' // fixture parser is inert unless a test opts in

import { parsers, matchParser, parseEmail } from './parsers/index.js'
import { toCandidates, toText } from './inbox.js'
import { fixture } from './parsers/fixture.js'
import { bca } from './parsers/bca.js'
import { bsi } from './parsers/bsi.js'
import { shopeepay } from './parsers/shopeepay.js'
import { generic } from './parsers/generic.js'

// Synthetic emails built here; no real user mail is ever involved.
const email = (over = {}) => ({
  from: 'fixture@glowup.test', subject: 'test', text: '', date: new Date('2026-12-09T10:00:00Z'),
  messageId: '<fixture-1@glowup.test>', ...over,
})

describe('registry', () => {
  it('has unique ids and generic last', () => {
    const ids = parsers.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.at(-1)).toBe('generic')
  })
  it('marks the fixture and bca parsers verified', () => {
    expect(parsers.filter((p) => p.verified).map((p) => p.id)).toEqual(['fixture', 'bca'])
  })
  it('matches on the From address inside a display name', () => {
    expect(matchParser('GlowUp Fixture <FIXTURE@glowup.test>')?.id).toBe('fixture')
  })
  it('falls back to generic for an unknown sender', () => {
    expect(matchParser('someone@gmail.com')?.id).toBe('generic')
  })
})

describe('fixture parser', () => {
  it('reads the JSON body', () => {
    const out = fixture.parse(email({ text: 'halo {"type":"spending","amount":25000,"category":"Food","note":"Kopi"}' }))
    expect(out).toEqual({ type: 'spending', amount: 25000, category: 'Food', note: 'Kopi', date: email().date })
  })
  it('returns null without a valid object', () => {
    expect(fixture.parse(email({ text: 'halo' }))).toBeNull()
    expect(fixture.parse(email({ text: '{bad json}' }))).toBeNull()
    expect(fixture.parse(email({ text: '{"type":"transfer","amount":1}' }))).toBeNull()
  })
})

describe('skeleton parsers', () => {
  it.each([bsi, shopeepay, generic])('%s is unverified', (p) => {
    expect(p.verified).toBe(false)
  })
  it('bank skeletons parse nothing', () => {
    expect(bsi.parse(email())).toBeNull()
    expect(shopeepay.parse(email())).toBeNull()
  })
  it('generic extracts an Rp amount but stays unverified', () => {
    expect(generic.parse(email({ text: 'Pembayaran Rp 15.000' }))).toEqual({
      type: 'spending', amount: 15000, category: 'Other', note: 'test', date: email().date,
    })
  })
})

describe('bca parser', () => {
  const flat = (s) => s.replace(/\s+/g, ' ').trim()
  const journal = (body, subject = 'Internet Transaction Journal') =>
    email({ from: 'bca@bca.co.id', subject, text: flat(body) })

  it('reads a QRIS debit from Total Payment', () => {
    const out = bca.parse(journal(`Status : Successful Transaction Date : 29 Nov 2026 20:36:31
      Transaction Type : QRIS Payment Payment to : ANDALUS STORE Merchant Location : KARANGANYAR, 57188, ID
      Acquirer : BCA Total Payment : IDR 12,000.00 RRN : 376295328 Reference No. : 9527120261129203628271QRS1`))
    expect(out).toMatchObject({ type: 'spending', amount: 12000, category: 'Shopping', date: new Date('2026-11-29T13:36:31Z') })
    expect(out.note).toContain('ANDALUS STORE')
  })

  it('reads a transfer from Transfer Amount', () => {
    const out = bca.parse(journal(`Status : Successful Transaction Date : 23 Nov 2026 17:37:15
      Transfer Type : Transfer to BCA Account Source of Fund : 8175xxxx94 Beneficiary Account : 7773261026
      Beneficiary Name : KEISHA DAFFA ARYANI Save to Beneficiary List : No
      Transfer Amount : IDR 150,000.00 Remarks : - Reference No. : 9527120261123173715447TRF1784028865`))
    expect(out).toMatchObject({ amount: 150000, category: 'Other' })
    expect(out.note).toContain('KEISHA DAFFA ARYANI')
  })

  it('charges the total (amount + admin fee) for an e-wallet top-up', () => {
    const out = bca.parse(journal(`Status : Successful Transaction Date : 01 Dec 2026 08:36:23
      Transaction Type : e-Wallet - GOPAY TOPUP Source of Fund : 817 - 5** - **94 Name : Rxxxx Sxxxxxx
      Phone No. : 0821 - 3544 - 6793 Amount : IDR 15,000.00 Admin Fee : IDR 1,000.00
      Total Payment : IDR 16,000.00 Reference No. : 9527120261201083623849TPP9943984100`))
    expect(out).toMatchObject({ amount: 16000 })
  })

  it('never writes a failed transaction', () => {
    expect(bca.parse(journal(`Status : Failed Transaction Date : 01 Dec 2026 10:32:32
      Transaction Type : e-Wallet - DANA Amount : IDR 10,000.00 Total Payment : IDR 10,000.00`))).toBeNull()
  })

  it('ignores a non-journal BCA mail', () => {
    expect(bca.parse(journal(`Activation Date : 30 Nov 2026 23:59:12 Phone Number : 0851xxxxxx50`,
      'Login with Biometrics Activation Notification'))).toBeNull()
  })
})

describe('parseEmail', () => {
  it('catches a throwing parser instead of aborting the run', () => {
    const boom = { id: 'boom', sender: /^boom@x\.test$/, verified: false, parse() { throw new Error('nope') } }
    parsers.unshift(boom) // before generic, which would otherwise match first
    try {
      expect(parseEmail(email({ from: 'boom@x.test' })).error).toBe('nope')
    } finally {
      parsers.shift()
    }
  })
})

describe('toCandidates', () => {
  const verifiedMail = email({ text: '{"type":"spending","amount":25000,"category":"Food"}' })
  it('turns a verified match into a candidate keyed by Message-ID', () => {
    const { candidates, skipped } = toCandidates([verifiedMail])
    expect(skipped).toEqual([])
    expect(candidates[0]).toMatchObject({ src: 'imap:<fixture-1@glowup.test>', amount: 25000, account: 'BCA' })
  })
  it('reports an unverified parser match under skipped, never as a candidate', () => {
    const { candidates, skipped } = toCandidates([email({ from: 'no-reply@bca.co.id', text: 'Pembayaran Rp 15.000' })])
    expect(candidates).toEqual([])
    // bca.parse() returns null -> unparsed; generic is never reached because bca matched
    expect(skipped[0]).toMatchObject({ parser: 'bca', src: 'imap:<fixture-1@glowup.test>' })
  })
  it('reports generic matches as unverified so they cannot write', () => {
    const { candidates, skipped } = toCandidates([email({ from: 'promo@shop.example', text: 'Diskon Rp 5.000' })])
    expect(candidates).toEqual([])
    expect(skipped[0]).toMatchObject({ parser: 'generic', reason: 'unverified-parser' })
  })
  it('ignores mail no parser claims', () => {
    const { candidates, skipped } = toCandidates([email({ from: '' })])
    expect(candidates).toEqual([])
    expect(skipped).toEqual([])
  })
  it('carries no src when the Message-ID is missing', () => {
    const { candidates } = toCandidates([email({ messageId: '', text: '{"type":"income","amount":1000}' })])
    expect(candidates[0].src).toBeNull()
  })
})

describe('toText', () => {
  it('strips html and joins whitespace', () => {
    expect(toText(Buffer.from('Subject: x\r\n\r\n<p>Halo  <b>Rp 5.000</b></p><style>a{}</style>'))).toBe('Halo Rp 5.000')
  })
})

describe('category rules from the real inbox', () => {


  it('maps the merchants seen in the real inbox', () => {
    const mk = (note) => ({
      subject: 'Internet Transaction Journal', from: 'bca@bca.co.id',
      date: new Date('2026-11-29T02:36:31Z'),
      text: `Status : Successful\nTransaction Date : 29 Nov 2026 09:36:31\nTransaction Type : QRIS Payment\nPayment to : ${note}\nMerchant Location : JAKARTA\nTotal Payment : IDR 10.000,00`,
    })
    const rules = [
      ['DATACELL SELULER', 'Bills'],
      ['PT. Telekomunikasi Selular', 'Bills'],
      ['Beli Kredit Top Up', 'Bills'],
      ['INTERNET RAKYAT', 'Bills'],
      ['Kolektifarent Kamera', 'Fun'],
      ['TIX ID', 'Fun'],
      ['MATRA PONSEL', 'Shopping'],
      ['GERBANG GATE', 'Other'],
    ]
    for (const [note, want] of rules) expect(bca.parse(mk(note)).category, note).toBe(want)
  })

  it('reads an e-wallet top-up as a transfer, not spending', () => {
    const e = {
      subject: 'Internet Transaction Journal', from: 'bca@bca.co.id',
      date: new Date('2026-12-01T02:00:00Z'),
      text: 'Status : Successful\nTransaction Date : 01 Dec 2026 09:00:00\nTransaction Type : e-Wallet - GOPAY TOPUP\nName : Rxxxx Sxxxxxx\nAmount : IDR 16,000.00',
    }
    expect(bca.parse(e)).toMatchObject({ type: 'transfer', amount: 16000, category: '', toAccount: 'GOPAY' })
  })
})
