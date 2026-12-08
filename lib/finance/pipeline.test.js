import { describe, it, expect, vi, beforeEach } from 'vitest'

process.env.FINANCE_ALLOW_FIXTURE = '1' // fixture parser is inert unless a test opts in

const store = { target: 'u-1', state: null, written: null }
vi.mock('./supabase.js', () => ({
  readTarget: async () => store.target,
  readState: async () => store.state,
  writeState: async (_env, _id, data) => { store.written = data; return '2026-12-09T18:00:00Z' },
}))

const { run } = await import('./pipeline.js')

const accounts = [{ id: 'bca-id', name: 'BCA', start: 0 }]
const baseState = () => ({ v: 4, money: { accounts, txns: [], goals: [], deposits: [], wishlist: [], budgets: [] } })
const email = (over = {}) => ({
  from: 'fixture@glowup.test', subject: 'tx', text: '{"type":"spending","amount":25000,"category":"Food"}',
  date: new Date('2026-12-09T10:00:00Z'), messageId: '<m1@glowup.test>', ...over,
})
const env = { GMAIL_USER: 'a@b.c', GMAIL_APP_PASSWORD: 'abcd efgh' }

beforeEach(() => { store.target = 'u-1'; store.state = baseState(); store.written = null })

describe('run', () => {
  it('writes verified candidates into the merged state and bumps the row', async () => {
    const out = await run({ env, inbox: async () => [email()] })
    expect(out.written).toBe(true)
    expect(out.added).toHaveLength(1)
    expect(store.written.money.txns[0]).toMatchObject({ amount: 25000, accountId: 'bca-id', src: 'imap:<m1@glowup.test>' })
  })

  it('writes nothing in dry mode but still returns the candidates', async () => {
    const out = await run({ env, dry: true, inbox: async () => [email()] })
    expect(out.written).toBe(false)
    expect(store.written).toBeNull()
    expect(out.candidates).toHaveLength(1)
  })

  it('writes nothing when only unverified parsers match', async () => {
    const out = await run({ env, inbox: async () => [email({ from: 'promo@shop.example', text: 'Diskon Rp 5.000' })] })
    expect(out.written).toBe(false)
    expect(store.written).toBeNull()
    expect(out.skipped[0].reason).toBe('unverified-parser')
  })

  it('errors instead of guessing when finance_target is empty', async () => {
    store.target = null
    const out = await run({ env, inbox: async () => [email()] })
    expect(out.ok).toBe(false)
    expect(store.written).toBeNull()
  })

  it('errors when the user has no state row yet', async () => {
    store.state = null
    const out = await run({ env, inbox: async () => [email()] })
    expect(out.ok).toBe(false)
    expect(store.written).toBeNull()
  })

  it('throws when the Gmail credentials are missing', async () => {
    await expect(run({ env: {}, inbox: async () => [email()] })).rejects.toThrow(/GMAIL/)
  })
})