// BCA "Internet Transaction Journal" (myBCA). Verified against real mail from
// bca@bca.co.id: QRIS Payment, Transfer to BCA Account and e-Wallet top-ups.
// Only a Successful debit is ever returned; failed attempts and unknown layouts return
// null so a wrong amount can never reach the ledger.
const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 }

// "29 Nov 2026 20:36:31" is WIB, so subtract 7h to get the real instant.
function wib(stamp) {
  const m = /(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})/.exec(stamp || '')
  if (!m || MONTHS[m[2]] === undefined) return null
  return new Date(Date.UTC(+m[3], MONTHS[m[2]], +m[1], +m[4] - 7, +m[5], +m[6]))
}

const idr = (s) => {
  if (s === null) return null
  const n = Number(String(s).replace(/,/g, ''))
  return Number.isFinite(n) && n > 0 ? n : null
}

const grab = (text, re) => { const m = re.exec(text); return m ? m[1].trim() : null }

// Merchant -> app category. Anything unmatched stays 'Other' on purpose: a wrong
// category is one tap to fix in the app, a wrong amount is not.
const RULES = [
  ['Fun', /game|steam|bioskop|cinema|xxi|cgv|konser|hiburan|netflix|spotify|youtube|disney|rental|kolektifarent|kamera|tix ?id/i],
  ['Food', /food|kafe|cafe|kopi|coffee|resto|rumah makan|warung|bakso|ayam|martabak|nasi|minuman|boba|bakery|donat|pizza|mcd|kfc|jco|starbucks|geprek|sate|sushi|dimsum/i],
  ['Transport', /grab|gojek|ojol|transport|parkir|tol\b|bensin|pertamina|spbu|kereta|krl|mrt|lrt|tiket\.com|travel|maxim|indrive/i],
  ['Bills', /pln|listrik|token|telkom|telekomunikasi|indosat|telkomsel|cell\b|xl\b|tri\b|by\.u|indihome|pulsa|paket data|kuota|bpjs|pdam|tagihan|kredit|internet rakyat|langganan|subscription|openai|vercel|supabase|github|cloudflare/i],
  ['Education', /dicoding|coursera|udemy|kursus|bootcamp|buku|sekolah|kampus|kuliah|belajar|trainer/i],
  ['Health', /apotek|pharmacy|klinik|rumah sakit|dokter|gym|vitamin|sehat/i],
  ['Shopping', /shopee|tokopedia|lazada|blibli|indomaret|alfamart|supermarket|hypermarket|toko\b|store\b|mart\b|mall\b|uniqlo|zara|sociolla|ponsel/i],
]
// Exported so a repair script can re-derive categories with the same rules.
export const bcaCategory = (s) => (RULES.find(([, re]) => re.test(s)) || ['Other'])[0]
const category = bcaCategory

export const bca = {
  id: 'bca',
  sender: /^[a-z0-9._-]+@(?:[a-z0-9-]+\.)*bca\.co\.id$/i,
  verified: true,
  account: 'BCA',
  parse(email) {
    const text = String(email?.text ?? '')
    if (!/Internet Transaction Journal/i.test(email?.subject || '')
      && !/You just made a transaction through myBCA/i.test(text)) return null
    if (!/Status\s*:\s*Successful/i.test(text)) return null // failed/pending moves no money
    const date = wib(grab(text, /Transaction Date\s*:\s*(\d{1,2} [A-Za-z]{3} \d{4} \d{1,2}:\d{2}:\d{2})/))
    if (!date) return null
    // Total Payment already includes the admin fee, i.e. what actually left the account.
    const amount = idr(grab(text, /Total Payment\s*:\s*IDR\s*([\d.,]+)/))
      ?? idr(grab(text, /(?:No )?Transfer Amount\s*:\s*IDR\s*([\d.,]+)/))
      ?? idr(grab(text, /(?<!Fee )Amount\s*:\s*IDR\s*([\d.,]+)/))
    if (!amount) return null
    const who = grab(text, /Payment to\s*:\s*(.+?)(?=\s+Merchant Location\s*:)/)
      ?? grab(text, /Beneficiary Name\s*:\s*(.+?)(?=\s+Save to Beneficiary List\s*:)/)
      ?? grab(text, /(?<!Beneficiary )Name\s*:\s*(.+?)(?=\s+Phone No\.\s*:)/)
    const kind = grab(text, /(?:Transaction|Transfer) Type\s*:\s*(.+?)(?=\s+(?:Payment to|Source of Fund|Beneficiary|Name|Amount|Total)\s*:)/)
    const note = [kind, who].filter(Boolean).join(' \u00b7 ').slice(0, 80) || 'BCA'
    // An e-wallet top-up only moves money into your own wallet, so counting it as spending
    // would double-count whatever you buy with it.
    const type = /^e-Wallet\b/i.test(kind || '') ? 'transfer' : 'spending'
    // "e-Wallet - SHOPEEPAY TOPUP" -> "SHOPEEPAY": only used when the app has that account.
    const wallet = type === 'transfer' ? kind.replace(/^e-Wallet\s*-\s*/i, '').replace(/\s*top\s*up$/i, '') : null
    return {
      type, amount: Math.round(amount),
      category: type === 'transfer' ? '' : category(`${who ?? ''} ${note}`),
      ...(wallet ? { toAccount: wallet } : {}), note, date,
    }
  },
}
