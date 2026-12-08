// 'Rp 25.000' / 'Rp25.000,00' / 'IDR 25,000.00' -> 25000. Null when there is no amount.
// Deliberately not src/money.js#parseAmount: that one pulls in the React store, and this
// runs in a serverless function.
export function rpAmount(text) {
  const m = /(?:rp|idr)\.?\s*([\d][\d.,]*)/i.exec(String(text ?? ''))
  if (!m) return null
  const raw = m[1].replace(/[.,]+$/, '')
  // A 1-2 digit tail after a separator is a decimal part; 3 digits is a thousands group.
  const dec = /[.,]\d{1,2}$/.exec(raw)
  const n = Number((dec ? raw.slice(0, dec.index) : raw).replace(/[.,]/g, ''))
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null
}