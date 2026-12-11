// Pure merge of parsed email candidates into the app's money state.
// The cron PUTs the whole jsonb row back, so this never mutates its input: a partially
// merged object written on an error would corrupt the ledger.
import { jakartaDate } from './time.js'

// Mirrors src/pages/Money.jsx — the app only renders these two lists.
export const CATEGORIES = {
  spending: ['Food', 'Transport', 'Shopping', 'Bills', 'Education', 'Health', 'Fun', 'Other'],
  income: ['Salary', 'Gift', 'Side job', 'Other'],
}

// Same uid shape the app uses (src/pages/Money.jsx), so ids look alike everywhere.
const uid = () => Math.random().toString(36).slice(2, 10)

// candidate: { src, type, amount, account (name hint), category, note, date }
// type 'transfer' (an e-wallet top-up) has no category and no target account yet.
// -> { state, added, skipped: [{ src, reason }] }
export function mergeTransactions(state, candidates) {
  const money = state?.money
  const txns = money?.txns
  if (!Array.isArray(txns) || !Array.isArray(money.accounts)) {
    return { state, added: [], skipped: candidates.map((c) => ({ src: c?.src, reason: 'no-state' })) }
  }
  const seen = new Set(txns.map((t) => t.src).filter(Boolean))
  const added = []
  const skipped = []

  for (const c of candidates) {
    const src = c?.src
    if (!src) { skipped.push({ src, reason: 'no-src' }); continue }
    if (seen.has(src)) { skipped.push({ src, reason: 'duplicate' }); continue }
    seen.add(src) // a second copy later in the same batch is a duplicate too

    const { type } = c
    if (type !== 'spending' && type !== 'income' && type !== 'transfer') { skipped.push({ src, reason: 'bad-type' }); continue }
    const amount = Math.round(Number(c.amount))
    if (!Number.isFinite(amount) || amount <= 0) { skipped.push({ src, reason: 'bad-amount' }); continue }
    const name = String(c.account ?? '').toLowerCase()
    const account = name && money.accounts.find((a) => String(a.name ?? '').toLowerCase() === name)
    if (!account) { skipped.push({ src, reason: 'no-account' }); continue }
    const date = jakartaDate(c.date)
    if (!date) { skipped.push({ src, reason: 'bad-date' }); continue }

    const t = {
      id: uid(),
      type,
      amount,
      accountId: account.id,
      category: CATEGORIES[type]?.includes(c.category) ? c.category : type === 'transfer' ? '' : 'Other',
      note: String(c.note ?? ''),
      date,
      src,
    }
    // A top-up into a wallet the app already models lands in that wallet's balance.
    const wallet = c.toAccount && money.accounts.find((a) => String(a.name ?? '').toLowerCase() === String(c.toAccount).toLowerCase())
    if (wallet) t.toAccountId = wallet.id
    added.push(t)
  }

  return { state: { ...state, money: { ...money, txns: [...txns, ...added] } }, added, skipped }
}