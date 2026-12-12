import { describe, it, expect, beforeEach } from 'vitest'
import { todayKey, shiftDays, dayStats, daySummary, migrate, initialState, fmtDay, currentStreak, bestStreak, scheduledOn, getState, resetAll, addTask, toggleTask, updateTask, removeTaskDay } from './store.js'
import { parseAmount, balance, startFor, collapseAccounts, monthTotal, monthByCategory, goalProgress as savingsGoalProgress, wishlistReady, wishlistDaysLeft, monthKey, prevMonth, monthReport, budgetStatus, wishlistMonthly } from './money.js'
import { periodRange, goalProgress, manualDone } from './goals.js'

const tasks = [
  { id: 'a', cat: 'gym', title: 'A' },
  { id: 'b', cat: 'gym', title: 'B' },
  { id: 'c', cat: 'habits', title: 'C' },
  { id: 'd', cat: 'habits', title: 'D' },
  { id: 'e', cat: 'skincare', title: 'E' },
]
const now = new Date(2026, 10, 29, 10) // 29 Nov 2026 local
const k = (n) => todayKey(shiftDays(now, n))
const ALL = ['a', 'b', 'c', 'd', 'e']
const FOUR = ['a', 'b', 'c', 'd'] // 80%

describe('todayKey', () => {
  it('pads local date', () => {
    expect(todayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
  it('crosses month boundaries', () => {
    expect(todayKey(shiftDays(new Date(2026, 2, 1), -1))).toBe('2026-02-28')
  })
})

describe('dayStats', () => {
  const s = { tasks, logs: { [k(0)]: ['a', 'c', 'zzz'] } }
  it('computes overall %, ignoring unknown ids', () => {
    expect(dayStats(s, k(0))).toEqual({ done: 2, total: 5, pct: 40 })
  })
  it('computes per category', () => {
    expect(dayStats(s, k(0), 'gym')).toEqual({ done: 1, total: 2, pct: 50 })
  })
  it('handles empty', () => {
    expect(dayStats({ tasks: [], logs: {} }, k(0))).toEqual({ done: 0, total: 0, pct: 0 })
  })
})

describe('streaks', () => {
  it('counts today when met', () => {
    const s = { tasks, logs: { [k(0)]: FOUR, [k(-1)]: ALL, [k(-2)]: FOUR, [k(-3)]: ['a'] } }
    expect(currentStreak(s, now)).toBe(3)
  })
  it('does not break when today is still in progress', () => {
    const s = { tasks, logs: { [k(0)]: ['a'], [k(-1)]: ALL, [k(-2)]: ALL } }
    expect(currentStreak(s, now)).toBe(2)
  })
  it('is 0 when yesterday missed and today not met', () => {
    const s = { tasks, logs: { [k(-2)]: ALL } }
    expect(currentStreak(s, now)).toBe(0)
  })
  it('best streak finds longest run with gaps', () => {
    const s = { tasks, logs: { [k(-10)]: ALL, [k(-9)]: ALL, [k(-8)]: ALL, [k(-7)]: ['a'], [k(-1)]: ALL, [k(0)]: ALL } }
    expect(bestStreak(s)).toBe(3)
  })
})

describe('schedule', () => {
  const mon = new Date(2026, 10, 30) // Monday
  const tue = new Date(2026, 11, 1)
  it('missing days means every day', () => {
    expect(ALL_DAYS_CHECK.every((d) => scheduledOn({ id: 'x' }, d))).toBe(true)
  })
  it('respects specific days', () => {
    expect(scheduledOn({ days: [1] }, mon)).toBe(true)
    expect(scheduledOn({ days: [1] }, tue)).toBe(false)
  })
  it('dayStats skips off-day tasks (local key parse)', () => {
    const s = { tasks: [...tasks, { id: 'm', cat: 'gym', title: 'M', days: [1] }], logs: {} }
    expect(dayStats(s, todayKey(tue), 'gym').total).toBe(2)
    expect(dayStats(s, todayKey(mon), 'gym').total).toBe(3)
  })
  it('streak excludes off-day tasks', () => {
    // 'x' only runs on Monday; 29 Nov 2026 is Sunday, so FOUR of five = 80%.
    const s = { tasks: [...tasks, { id: 'x', cat: 'gym', title: 'X', days: [1] }], logs: { [k(0)]: FOUR, [k(-1)]: FOUR } }
    expect(currentStreak(s, now)).toBe(2)
  })
})
const ALL_DAYS_CHECK = Array.from({ length: 7 }, (_, i) => new Date(2026, 10, 29 + i))

describe('routine CRUD', () => {
  let id
  beforeEach(() => {
    resetAll()
    addTask('gym', 'Plank')
    id = getState().tasks.at(-1).id
  })
  const task = () => getState().tasks.find((t) => t.id === id)

  it('updateTask renames with trim', () => {
    updateTask(id, { title: '  Plank 2 menit  ' })
    expect(task().title).toBe('Plank 2 menit')
  })
  it('updateTask ignores empty title, invalid cat, empty days', () => {
    updateTask(id, { title: '   ', cat: 'nope', days: [] })
    expect(task()).toMatchObject({ title: 'Plank', cat: 'gym', days: [0, 1, 2, 3, 4, 5, 6] })
  })
  it('updateTask changes cat and days; unknown id is a no-op', () => {
    updateTask(id, { cat: 'habits', days: [5, 1] })
    expect(task()).toMatchObject({ cat: 'habits', days: [1, 5] })
    const before = getState()
    updateTask('missing', { title: 'X' })
    expect(getState()).toBe(before)
  })
  it('removeTaskDay drops one day from an every-day task', () => {
    removeTaskDay(id, 1)
    expect(task().days).toEqual([0, 2, 3, 4, 5, 6])
  })
  it('removeTaskDay treats missing days as every day', () => {
    getState().tasks.find((t) => t.id === id).days = undefined
    removeTaskDay(id, 0)
    expect(task().days).toEqual([1, 2, 3, 4, 5, 6])
  })
  it('removing the only day deletes the task and strips logs', () => {
    updateTask(id, { days: [3] })
    toggleTask(id, '2026-11-25')
    removeTaskDay(id, 3)
    expect(task()).toBeUndefined()
    expect(getState().logs['2026-11-25']).not.toContain(id)
  })
})

describe('migrate (v1 -> v2)', () => {
  const old = {
    name: 'Sana',
    tasks: [
      { id: 't1', cat: 'gym', title: 'Latihan 45 menit' },
      { id: 't2', cat: 'skincare', title: 'Makan sayur' },
      { id: 't3', cat: 'skincare', title: 'Skincare pagi', days: [1, 3] },
      { id: 't4', cat: 'habits', title: 'Jalan 6000 langkah kalau sempat' }, // user-written: untouched
    ],
    logs: { '2026-11-29': ['t1', 't2'] },
  }
  const m = migrate(old)
  it('gates on onboarded instead of name', () => {
    expect(m).toMatchObject({ v: 4, onboarded: true })
    expect(m).not.toHaveProperty('name')
  })
  it('translates only exact seed titles, moves vegetables to nutrition, keeps ids/days/logs', () => {
    expect(m.tasks).toEqual([
      { id: 't1', cat: 'gym', title: '45 min workout' },
      { id: 't2', cat: 'nutrition', title: 'Eat vegetables' },
      { id: 't3', cat: 'skincare', title: 'Morning skincare', days: [1, 3] },
      { id: 't4', cat: 'habits', title: 'Jalan 6000 langkah kalau sempat' },
    ])
    expect(m.logs).toEqual(old.logs)
    expect(old.tasks[1].cat).toBe('skincare') // input not mutated
  })
  it('is idempotent', () => {
    expect(migrate(m)).toEqual(m)
  })
  it('old state without a name stays un-onboarded; fresh state includes money', () => {
    expect(migrate({ name: '', tasks: [], logs: {} }).onboarded).toBe(false)
    const fresh = initialState()
    expect(migrate(fresh)).toBe(fresh)
    expect(fresh.tasks.filter((t) => t.cat === 'nutrition').map((t) => t.title)).toEqual(['Eat vegetables', 'Protein with every meal'])
    expect(fresh.money.accounts).toHaveLength(4)
  })
})

describe('daySummary', () => {
  const mon = '2026-11-30' // Monday
  const s = {
    tasks: [...tasks, { id: 'm', cat: 'gym', title: 'M', days: [1] }, { id: 'w', cat: 'nutrition', title: 'W', days: [3] }],
    logs: { [mon]: ['a', 'm', 'e', 'gone'] },
  }
  it('groups checked and missed scheduled tasks by category, in category order', () => {
    const r = daySummary(s, mon)
    expect({ done: r.done, total: r.total, pct: r.pct }).toEqual({ done: 3, total: 6, pct: 50 })
    expect(r.byCat.map((g) => [g.cat.id, g.done.map((t) => t.id), g.missed.map((t) => t.id)])).toEqual([
      ['gym', ['a', 'm'], ['b']],
      ['habits', [], ['c', 'd']],
      ['skincare', ['e'], []],
    ])
  })
  it('matches dayStats and skips off-day tasks (local key parse)', () => {
    const tue = '2026-12-01'
    const r = daySummary(s, tue)
    expect(r.byCat.flatMap((g) => [...g.done, ...g.missed]).map((t) => t.id)).not.toContain('m')
    expect({ done: r.done, total: r.total, pct: r.pct }).toEqual(dayStats(s, tue))
  })
  it('empty day', () => {
    expect(daySummary({ tasks: [], logs: {} }, mon)).toEqual({ done: 0, total: 0, pct: 0, byCat: [] })
  })
  it('fmtDay is English short format', () => {
    expect(fmtDay(new Date(2026, 10, 30))).toBe('Mon, 30 Nov')
  })
})

describe('money', () => {
  it('parseAmount handles friendly forms', () => {
    expect(parseAmount('15rb')).toBe(15000)
    expect(parseAmount('15k')).toBe(15000)
    expect(parseAmount('1.3jt')).toBe(1300000)
    expect(parseAmount('1,3jt')).toBe(1300000)
    expect(parseAmount('1.500.000')).toBe(1500000)
    expect(parseAmount('2500')).toBe(2500)
    expect(parseAmount('abc')).toBeNaN()
  })

  it('balance sums income/spending/transfers', () => {
    const s = {
      money: {
        accounts: [{ id: 'a', start: 1000 }, { id: 'b', start: 500 }],
        txns: [
          { id: 't1', type: 'income', amount: 2000, accountId: 'a' },
          { id: 't2', type: 'spending', amount: 300, accountId: 'a' },
          { id: 't3', type: 'transfer', amount: 500, accountId: 'a', toAccountId: 'b' },
        ],
      },
    }
    expect(balance({ id: 'a', start: 1000 }, s)).toBe(1000 + 2000 - 300 - 500)
    expect(balance({ id: 'b', start: 500 }, s)).toBe(500 + 500)
  })

  it('monthTotal sums by type and month', () => {
    const s = {
      money: {
        txns: [
          { type: 'income', amount: 100, date: '2026-11-01' },
          { type: 'income', amount: 200, date: '2026-11-15' },
          { type: 'spending', amount: 50, date: '2026-11-20' },
          { type: 'income', amount: 300, date: '2026-10-01' },
        ],
      },
    }
    expect(monthTotal(s, 'income', '2026-11')).toBe(300)
    expect(monthTotal(s, 'spending', '2026-11')).toBe(50)
  })

  it('goalProgress computes saved/pct/remaining/perMonth', () => {
    const s = { money: { deposits: [{ goalId: 'g1', amount: 300 }, { goalId: 'g1', amount: 200 }] } }
    const goal = { id: 'g1', target: 1000, deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] }
    const p = savingsGoalProgress(goal, s)
    expect(p.saved).toBe(500)
    expect(p.pct).toBe(50)
    expect(p.remaining).toBe(500)
    expect(p.perMonth).toBeGreaterThan(0)
  })

  it('wishlistReady enforces 7-day cool-off', () => {
    const past = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const recent = todayKey()
    expect(wishlistReady({ status: 'waiting', addedAt: past })).toBe(true)
    expect(wishlistReady({ status: 'waiting', addedAt: recent })).toBe(false)
    expect(wishlistReady({ status: 'want' })).toBe(true)
  })

  it('wishlistDaysLeft counts down', () => {
    const past = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    const recent = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    expect(wishlistDaysLeft({ status: 'waiting', addedAt: past })).toBe(0)
    expect(wishlistDaysLeft({ status: 'waiting', addedAt: recent })).toBeGreaterThan(0)
  })
})

describe('migrate (v2 -> v3)', () => {
  const v2 = { v: 2, onboarded: true, tasks: [], logs: {} }
  const v3 = migrate(v2)
  it('adds money defaults', () => {
    expect(v3.v).toBe(4)
    expect(v3.money.accounts).toHaveLength(4)
    expect(v3.money.accounts.map(a => a.name)).toEqual(['Cash', 'BCA', 'BSI', 'ShopeePay'])
    expect(v3.money.txns).toEqual([])
  })
  it('is idempotent', () => {
    expect(migrate(v3)).toEqual(v3)
  })
  it('keeps existing tasks/logs', () => {
    const s = { v: 2, onboarded: true, tasks: [{ id: 't1', cat: 'gym', title: 'Test' }], logs: { '2026-11-29': ['t1'] } }
    const m = migrate(s)
    expect(m.tasks).toEqual(s.tasks)
    expect(m.logs).toEqual(s.logs)
  })
})

describe('migrate (v3 -> v4)', () => {
  const v3 = { v: 3, onboarded: true, tasks: [], logs: {}, money: { accounts: [], txns: [], goals: [], deposits: [], wishlist: [] } }
  const v4 = migrate(v3)
  it('adds goals and money.budgets', () => {
    expect(v4.v).toBe(4)
    expect(v4.goals).toEqual([])
    expect(v4.money.budgets).toEqual([])
  })
  it('is idempotent', () => {
    expect(migrate(v4)).toEqual(v4)
  })
})

describe('goals', () => {
  it('periodRange: week Mon-Sun', () => {
    const wed = new Date(2026, 10, 25) // Wed 25 Nov 2026
    const { from, to } = periodRange('week', wed)
    expect(from).toBe('2026-11-23') // Monday
    expect(to).toBe('2026-11-29')   // Sunday
  })

  it('periodRange: week crosses month', () => {
    const tue = new Date(2026, 11, 1) // Tue 1 Dec 2026
    const { from, to } = periodRange('week', tue)
    expect(from).toBe('2026-11-30') // Monday Nov 30
    expect(to).toBe('2026-12-06')   // Sunday Dec 6
  })

  it('periodRange: month', () => {
    const { from, to } = periodRange('month', new Date(2026, 10, 15))
    expect(from).toBe('2026-11-01')
    expect(to).toBe('2026-11-30')
  })

  it('goalProgress: auto per-category counts days', () => {
    const s = { tasks: [{ id: 't1', cat: 'gym' }, { id: 't2', cat: 'gym' }, { id: 't3', cat: 'karir' }], logs: { '2026-11-23': ['t1'], '2026-11-24': ['t2'], '2026-11-25': ['t1', 't2'], '2026-11-30': ['t1'] } }
    const goal = { period: 'week', kind: 'auto', cat: 'gym', target: 4, createdAt: '2026-11-23' }
    const prog = goalProgress(goal, s, new Date(2026, 10, 25))
    expect(prog.count).toBe(3) // 23rd, 24th, 25th (30th outside week)
    expect(prog.target).toBe(4)
    expect(prog.met).toBe(false)
  })

  it('goalProgress: auto per-task', () => {
    const s = { tasks: [{ id: 't1', cat: 'gym' }, { id: 't2', cat: 'gym' }], logs: { '2026-11-23': ['t1'], '2026-11-24': ['t2'], '2026-11-25': ['t1'] } }
    const goal = { period: 'week', kind: 'auto', taskId: 't1', target: 2, createdAt: '2026-11-23' }
    const prog = goalProgress(goal, s, new Date(2026, 10, 25))
    expect(prog.count).toBe(2)
    expect(prog.met).toBe(true)
  })

  it('manualDone: resets outside period', () => {
    const goal = { period: 'week', kind: 'manual', done: true, doneAt: '2026-11-20' }
    const inPeriod = manualDone(goal, new Date(2026, 10, 25))
    expect(inPeriod).toBe(false) // 20th is in prev week
  })
})

describe('monthKey and prevMonth', () => {
  it('monthKey pads', () => {
    expect(monthKey(new Date(2026, 0, 1))).toBe('2026-01')
    expect(monthKey(new Date(2026, 10, 30))).toBe('2026-11')
  })

  it('prevMonth handles Jan -> Dec', () => {
    expect(prevMonth('2026-01')).toBe('2025-12')
    expect(prevMonth('2026-11')).toBe('2026-10')
  })
})

describe('monthReport', () => {
  it('totals and byCat', () => {
    const s = { money: { txns: [
      { type: 'income', amount: 1000, date: '2026-11-01' },
      { type: 'spending', amount: 200, category: 'Food', date: '2026-11-15' },
      { type: 'spending', amount: 100, category: 'Transport', date: '2026-11-20' },
      { type: 'income', amount: 500, date: '2026-10-15' },
    ] } }
    const rep = monthReport(s, '2026-11')
    expect(rep.income).toBe(1000)
    expect(rep.spending).toBe(300)
    expect(rep.net).toBe(700)
    expect(rep.byCat).toEqual({ Food: 200, Transport: 100 })
  })
})

describe('budgetStatus', () => {
  it('ok/warn/over thresholds', () => {
    const s = { money: { budgets: [{ category: 'Food', amount: 1000 }, { category: 'Transport', amount: 500 }, { category: 'Fun', amount: 100 }], txns: [
      { type: 'spending', amount: 500, category: 'Food', date: '2026-11-01' },
      { type: 'spending', amount: 450, category: 'Transport', date: '2026-11-01' },
      { type: 'spending', amount: 150, category: 'Fun', date: '2026-11-01' },
    ] } }
    const bs = budgetStatus(s, '2026-11')
    expect(bs[0]).toMatchObject({ category: 'Food', pct: 50, state: 'ok' })
    expect(bs[1]).toMatchObject({ category: 'Transport', pct: 90, state: 'warn' })
    expect(bs[2]).toMatchObject({ category: 'Fun', pct: 150, state: 'over', spent: 150, amount: 100 })
  })
})

describe('wishlistMonthly', () => {
  it('per-month saving from price', () => {
    const item = { price: 3000000, targetDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] }
    const s = { money: { goals: [], deposits: [] } }
    const m = wishlistMonthly(item, s)
    expect(m.months).toBeGreaterThanOrEqual(2)
    expect(m.perMonth).toBeGreaterThan(0)
    expect(m.passed).toBe(false)
  })

  it('from remaining goal amount', () => {
    const item = { price: 3000000, targetDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], goalId: 'g1' }
    const s = { money: { goals: [{ id: 'g1', target: 3000000 }], deposits: [{ goalId: 'g1', amount: 1000000 }] } }
    const m = wishlistMonthly(item, s)
    expect(m.perMonth).toBeGreaterThan(0)
    expect(m.months).toBeGreaterThanOrEqual(1)
  })

  it('passed date', () => {
    const item = { price: 1000, targetDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] }
    const s = { money: { goals: [], deposits: [] } }
    const m = wishlistMonthly(item, s)
    expect(m.passed).toBe(true)
  })
})

describe('money fixes', () => {
  it('parseAmount keeps decimals before rb/k and sign', async () => {
    const { parseAmount } = await import('./money.js')
    expect(parseAmount('1.5rb')).toBe(1500)
    expect(parseAmount('Rp 15.000')).toBe(15000)
    expect(parseAmount('-100rb')).toBe(-100000)
    expect(parseAmount('12,000')).toBe(12000)
    expect(parseAmount('2jt')).toBe(2000000)
    expect(parseAmount('')).toBeNaN()
  })
  it('budget exactly used is warn, past it is over', async () => {
    const { budgetStatus } = await import('./money.js')
    const s = (spent) => ({ money: { budgets: [{ id: 'b', category: 'Food', amount: 1000 }], txns: [{ type: 'spending', category: 'Food', amount: spent, date: '2026-11-05' }] } })
    expect(budgetStatus(s(1000), '2026-11')[0].state).toBe('warn')
    expect(budgetStatus(s(1001), '2026-11')[0].state).toBe('over')
    expect(budgetStatus(s(500), '2026-11')[0].state).toBe('ok')
  })
  it('wishlist cool-off flips at local midnight on day 7', async () => {
    const { wishlistDaysLeft, wishlistReady } = await import('./money.js')
    const item = { status: 'waiting', addedAt: '2026-11-23' }
    expect(wishlistDaysLeft(item, new Date(2026, 10, 29, 23, 59))).toBe(1)
    expect(wishlistReady(item, new Date(2026, 10, 29, 23, 59))).toBe(false)
    expect(wishlistReady(item, new Date(2026, 10, 30, 0, 1))).toBe(true)
  })
})

describe('monthsUntil + fmtRp', () => {
  it('counts calendar months, min 1', async () => {
    const { monthsUntil } = await import('./money.js')
    const now = new Date(2026, 10, 30, 10)
    expect(monthsUntil('2027-03-30', now)).toBe(4)
    expect(monthsUntil('2027-03-29', now)).toBe(3)
    expect(monthsUntil('2026-12-05', now)).toBe(1)
    expect(monthsUntil('2026-11-01', now)).toBe(1)
  })
  it('puts the minus before Rp', async () => {
    const { fmtRp } = await import('./money.js')
    expect(fmtRp(-50000)).toBe('-Rp 50.000')
    expect(fmtRp(1300000)).toBe('Rp 1.300.000')
  })
})

describe('startFor', () => {
  it('makes the balance read exactly the typed number, keeping history', async () => {
    const acc = { id: 'cash', name: 'Cash', start: 200000 }
    const state = { money: { accounts: [acc], txns: [
      { id: '1', type: 'spending', amount: 50000, accountId: 'cash', date: '2026-11-01' },
      { id: '2', type: 'income', amount: 10000, accountId: 'cash', date: '2026-11-02' },
    ] } }
    expect(balance(acc, state)).toBe(160000)
    const fixed = { ...acc, start: startFor(acc, state, 500000) }
    expect(balance(fixed, state)).toBe(500000)
    expect(state.money.txns).toHaveLength(2)
  })
})

describe('collapseAccounts', () => {
  it('folds two accounts with the same name and re-points their transactions', () => {
    const money = {
      accounts: [
        { id: 'c1', name: 'Cash', start: 0 },
        { id: 'b1', name: 'BCA', start: 100 },
        { id: 'c2', name: 'cash', start: 5000 },
      ],
      txns: [
        { id: 't1', type: 'spending', amount: 10, accountId: 'c2', date: '2026-12-01' },
        { id: 't2', type: 'transfer', amount: 20, accountId: 'b1', toAccountId: 'c2', date: '2026-12-02' },
      ],
    }
    const out = collapseAccounts(money)
    expect(out.accounts.map((a) => a.name)).toEqual(['Cash', 'BCA'])
    expect(out.accounts[0].start).toBe(5000)
    expect(out.txns[0].accountId).toBe('c1')
    expect(out.txns[1]).toMatchObject({ accountId: 'b1', toAccountId: 'c1' })
    expect(collapseAccounts(out)).toBe(out) // already collapsed: no-op, same object
  })
})
