import { parseKey, todayKey } from './store.js'

// parseAmount: '15rb' -> 15000, '1.3jt' -> 1300000, '1.500.000' -> 1500000
// One number: '1,3'/'1.3' is a decimal; '1.500'/'1.500.000' uses thousands separators.
function num(s) {
  if (!/^-?\d[\d.,]*$/.test(s)) return NaN
  const seps = s.match(/[.,]/g) || []
  if (seps.length > 1 || (seps.length === 1 && s.split(/[.,]/).pop().length === 3)) return parseFloat(s.replace(/[.,]/g, ''))
  return parseFloat(s.replace(',', '.'))
}

// Also: '1.5rb' -> 1500, 'Rp 15.000' -> 15000, '-100rb' -> -100000.
export function parseAmount(str) {
  let s = String(str ?? '').trim().toLowerCase().replace(/\s/g, '').replace(/^rp\.?/, '')
  if (!s) return NaN
  let mult = 1
  for (const [suf, m] of [['jt', 1e6], ['rb', 1e3], ['k', 1e3]]) if (s.endsWith(suf)) { s = s.slice(0, -suf.length); mult = m; break }
  const n = num(s)
  return isNaN(n) ? NaN : Math.round(n * mult)
}

export function fmtRp(n) {
  return (n < 0 ? '-Rp ' : 'Rp ') + new Intl.NumberFormat('id-ID').format(Math.abs(n))
}

// Whole calendar months from now until a 'YYYY-MM-DD' date (30 Nov -> 30 Mar = 4), min 1.
// Shared by savings deadlines and wishlist target dates so both suggest the same monthly amount.
export function monthsUntil(dateKey, now = new Date()) {
  const d = parseKey(dateKey)
  let m = (d.getFullYear() - now.getFullYear()) * 12 + (d.getMonth() - now.getMonth())
  if (d.getDate() < now.getDate()) m--
  return Math.max(1, m)
}

export function balance(acc, state) {
  const txns = state.money.txns.filter(t => t.accountId === acc.id || t.toAccountId === acc.id)
  return acc.start + txns.reduce((sum, t) => {
    if (t.type === 'income' && t.accountId === acc.id) return sum + t.amount
    if (t.type === 'spending' && t.accountId === acc.id) return sum - t.amount
    if (t.type === 'transfer' && t.accountId === acc.id) return sum - t.amount
    if (t.type === 'transfer' && t.toAccountId === acc.id) return sum + t.amount
    return sum
  }, 0)
}

// The start value that makes an account read exactly `target` with its existing transactions —
// editing a balance corrects the number, it does not rewrite history.
export function startFor(acc, state, target) {
  return target - (balance(acc, state) - acc.start)
}

// Two generations of the seeded accounts (same name, different id) must not coexist: fold
// them into the first one, sum their opening balances and re-point their transactions at it.
export function collapseAccounts(money) {
  const byName = new Map()
  const alias = new Map()
  const accounts = []
  for (const a of money.accounts || []) {
    const key = String(a.name ?? '').trim().toLowerCase()
    const keep = byName.get(key)
    if (!keep) { const copy = { ...a }; byName.set(key, copy); accounts.push(copy); continue }
    alias.set(a.id, keep.id)
    keep.start = (keep.start || 0) + (a.start || 0)
  }
  if (alias.size === 0) return money
  const fix = (id) => alias.get(id) || id
  return {
    ...money,
    accounts,
    txns: (money.txns || []).map((t) => {
      const accountId = fix(t.accountId)
      const toAccountId = t.toAccountId && fix(t.toAccountId)
      return accountId === t.accountId && toAccountId === (t.toAccountId || undefined)
        ? t
        : { ...t, accountId, ...(t.toAccountId && { toAccountId }) }
    }),
  }
}

export function monthTotal(state, type, yyyymm) {
  return state.money.txns.filter(t => t.type === type && t.date.startsWith(yyyymm))
    .reduce((s, t) => s + t.amount, 0)
}

export function monthByCategory(state, yyyymm) {
  const cats = {}
  state.money.txns.filter(t => t.type === 'spending' && t.date.startsWith(yyyymm)).forEach(t => {
    cats[t.category] = (cats[t.category] || 0) + t.amount
  })
  return cats
}

export function goalProgress(goal, state) {
  const deps = state.money.deposits.filter(d => d.goalId === goal.id)
  const saved = deps.reduce((s, d) => s + d.amount, 0)
  const pct = goal.target ? Math.min(100, Math.round((saved / goal.target) * 100)) : 0
  const remaining = Math.max(0, goal.target - saved)
  let perMonth = 0
  if (goal.deadline && remaining > 0) {
    const months = monthsUntil(goal.deadline)
    perMonth = Math.ceil(remaining / months)
  }
  return { saved, pct, remaining, perMonth }
}

// 7-day cool-off on local calendar dates: flips at local midnight.
export function wishlistDaysLeft(item, now = new Date()) {
  if (item.status !== 'waiting') return 0
  const ready = parseKey(item.addedAt)
  ready.setDate(ready.getDate() + 7)
  return Math.max(0, Math.round((ready - parseKey(todayKey(now))) / (24 * 60 * 60 * 1000)))
}

export function wishlistReady(item, now = new Date()) {
  if (item.status === 'want') return true
  return item.status === 'waiting' && wishlistDaysLeft(item, now) === 0
}

export function monthKey(date) {
  const y = date.getFullYear(), m = date.getMonth() + 1
  return `${y}-${String(m).padStart(2, '0')}`
}

export function prevMonth(yyyymm) {
  const [y, m] = yyyymm.split('-').map(Number)
  const prev = new Date(y, m - 2, 1)
  return monthKey(prev)
}

export function monthReport(state, yyyymm) {
  const income = monthTotal(state, 'income', yyyymm)
  const spending = monthTotal(state, 'spending', yyyymm)
  const byCat = monthByCategory(state, yyyymm)
  return { income, spending, net: income - spending, byCat }
}

export function budgetStatus(state, yyyymm) {
  const spent = monthByCategory(state, yyyymm)
  return (state.money.budgets || []).map(b => {
    const s = spent[b.category] || 0
    const pct = b.amount ? Math.round((s / b.amount) * 100) : 0
    // Exactly on budget is a warning, only spending past it is 'over'.
    const st = s > b.amount ? 'over' : pct >= 80 ? 'warn' : 'ok'
    return { category: b.category, amount: b.amount, spent: s, pct, state: st }
  })
}

// Wishlist target date: monthly saving needed from remaining price (or remaining goal amount)
export function wishlistMonthly(item, state) {
  if (!item.targetDate) return null
  // Local dates: new Date('YYYY-MM-DD') is UTC midnight, which is 07:00 in Indonesia.
  const now = new Date()
  const months = monthsUntil(item.targetDate, now)
  let remaining = item.price
  if (item.goalId) {
    const goal = state.money.goals.find(g => g.id === item.goalId)
    if (goal) {
      const prog = goalProgress(goal, state)
      remaining = prog.remaining
    }
  }
  return { perMonth: Math.ceil(remaining / months), months, passed: item.targetDate < todayKey(now) }
}
