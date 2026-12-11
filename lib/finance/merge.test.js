import { describe, it, expect } from 'vitest'
import { mergeTransactions, CATEGORIES } from './merge.js'
import { jakartaDate } from './time.js'
import { rpAmount } from './amount.js'

const accounts = [
  { id: 'a1', name: 'Cash', start: 0 },
  { id: 'a2', name: 'BCA', start: 0 },
  { id: 'a3', name: 'BSI', start: 0 },
  { id: 'a4', name: 'ShopeePay', start: 0 },
]
const state = (txns = []) => ({ v: 4, money: { accounts, txns, goals: [], deposits: [], wishlist: [], budgets: [] } })
const cand = (over = {}) => ({
  src: 'imap:<one@x>', type: 'spending', amount: 25000, account: 'BCA',
  category: 'Food', note: 'Kopi', date: '2026-12-09', ...over,
})

describe('mergeTransactions', () => {
  it('adds a candidate in exactly the shape Money.jsx writes', () => {
    const { state: next, added, skipped } = mergeTransactions(state(), [cand()])
    expect(skipped).toEqual([])
    expect(added).toHaveLength(1)
    const t = next.money.txns[0]
    expect(Object.keys(t).sort()).toEqual(['accountId', 'amount', 'category', 'date', 'id', 'note', 'src', 'type'])
    expect(t).toMatchObject({ type: 'spending', amount: 25000, accountId: 'a2', category: 'Food', note: 'Kopi', date: '2026-12-09', src: 'imap:<one@x>' })
    expect(t.id).toMatch(/^[a-z0-9]{8}$/)
  })

  it('keeps the surrounding state untouched and never mutates its input', () => {
    const s = state([{ id: 'x', type: 'income', amount: 1, accountId: 'a1', category: 'Other', note: '', date: '2026-01-01' }])
    const snapshot = JSON.parse(JSON.stringify(s))
    const { state: next } = mergeTransactions(s, [cand()])
    expect(s).toEqual(snapshot)
    expect(s.money.txns).toHaveLength(1)
    expect(next).not.toBe(s)
    expect(next.money.txns).toHaveLength(2)
    expect(next.v).toBe(4)
  })

  it('lands a top-up in the wallet account when the app has one', () => {
    const { added } = mergeTransactions(state(), [cand({ type: 'transfer', category: '', toAccount: 'shopeepay' })])
    expect(added[0].toAccountId).toBe('a4')
    const { added: none } = mergeTransactions(state(), [cand({ src: 'imap:<two@x>', type: 'transfer', category: '', toAccount: 'GoPay' })])
    expect(none[0]).not.toHaveProperty('toAccountId')
  })

  it('accepts a transfer with no category', () => {
    const { added } = mergeTransactions(state(), [cand({ type: 'transfer', category: 'Bills' })])
    expect(added[0]).toMatchObject({ type: 'transfer', accountId: 'a2', category: '' })
  })

  it('skips a src already in the ledger', () => {
    const s = state([{ id: 'x', type: 'spending', amount: 1, accountId: 'a2', category: 'Other', note: '', date: '2026-01-01', src: 'imap:<one@x>' }])
    const { added, skipped } = mergeTransactions(s, [cand()])
    expect(added).toEqual([])
    expect(skipped).toEqual([{ src: 'imap:<one@x>', reason: 'duplicate' }])
  })

  it('dedupes within the candidate batch', () => {
    const { added, skipped } = mergeTransactions(state(), [cand(), cand()])
    expect(added).toHaveLength(1)
    expect(skipped).toEqual([{ src: 'imap:<one@x>', reason: 'duplicate' }])
  })

  it('skips instead of inventing an account', () => {
    const { added, skipped } = mergeTransactions(state(), [cand({ account: 'Mandiri' })])
    expect(added).toEqual([])
    expect(skipped[0].reason).toBe('no-account')
  })

  it('matches accounts case-insensitively via the parser account name', () => {
    const { added } = mergeTransactions(state(), [cand({ account: 'shopeePAY', src: 'imap:<s@x>' })])
    expect(added[0].accountId).toBe('a4')
  })

  it('falls back to Other for an unknown category, keeps a valid one', () => {
    const { added } = mergeTransactions(state(), [
      cand({ category: 'Gambling', src: 'imap:<a@x>' }),
      cand({ category: 'Side job', type: 'income', src: 'imap:<b@x>' }),
    ])
    expect(added.map((t) => t.category)).toEqual(['Other', 'Side job'])
  })

  it('rejects a non-positive, non-integer or missing amount', () => {
    const { added, skipped } = mergeTransactions(state(), [
      cand({ amount: 0, src: 'imap:<z@x>' }), cand({ amount: -5, src: 'imap:<y@x>' }),
      cand({ amount: 'NaN', src: 'imap:<w@x>' }), cand({ amount: undefined, src: 'imap:<v@x>' }),
    ])
    expect(added).toEqual([])
    expect(skipped.every((s) => s.reason === 'bad-amount')).toBe(true)
  })

  it('rounds a fractional amount to whole rupiah', () => {
    const { added } = mergeTransactions(state(), [cand({ amount: 25000.6 })])
    expect(added[0].amount).toBe(25001)
  })

  it('rejects a bad type or missing src', () => {
    const { added, skipped } = mergeTransactions(state(), [cand({ type: 'bogus' }), cand({ src: null })])
    expect(added).toEqual([])
    expect(skipped.map((s) => s.reason)).toEqual(['bad-type', 'no-src'])
  })

  it('refuses to run on a state with no money.txns', () => {
    const { state: next, added, skipped } = mergeTransactions({ v: 4 }, [cand()])
    expect(added).toEqual([])
    expect(skipped[0].reason).toBe('no-state')
    expect(next).toEqual({ v: 4 })
  })

  it('whitelists only the app categories', () => {
    expect(CATEGORIES.spending).toEqual(['Food', 'Transport', 'Shopping', 'Bills', 'Education', 'Health', 'Fun', 'Other'])
    expect(CATEGORIES.income).toEqual(['Salary', 'Gift', 'Side job', 'Other'])
  })
})

describe('jakartaDate', () => {
  it('converts a UTC instant to the WIB calendar date', () => {
    // 17:30 UTC on 9 Dec is 00:30 WIB on 10 Dec.
    expect(jakartaDate('2026-12-09T17:30:00Z')).toBe('2026-12-10')
    expect(jakartaDate(new Date('2026-12-09T16:59:00Z'))).toBe('2026-12-09')
  })
  it('returns null for junk', () => {
    expect(jakartaDate(null)).toBeNull()
    expect(jakartaDate('')).toBeNull()
    expect(jakartaDate('not a date')).toBeNull()
  })
})

describe('rpAmount', () => {
  it('reads Indonesian and IDR money formats', () => {
    expect(rpAmount('Transfer Rp 25.000 berhasil')).toBe(25000)
    expect(rpAmount('IDR 1,250,000.00')).toBe(1250000)
    expect(rpAmount('Rp25.000,00')).toBe(25000)
    expect(rpAmount('Total: Rp 1.500.000')).toBe(1500000)
  })
  it('returns null when there is no amount', () => {
    expect(rpAmount('no money here')).toBeNull()
    expect(rpAmount('Rp 0')).toBeNull()
  })
})