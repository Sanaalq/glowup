import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore, update, todayKey, syncTransactions } from '../store.js'
import { configured as cloudOn } from '../cloud.js'
import { parseAmount, fmtRp, balance, startFor, monthTotal, monthByCategory, monthKey, prevMonth, monthReport, budgetStatus } from '../money.js'
import Icon from '../Icon.jsx'

const uid = () => Math.random().toString(36).slice(2, 10)
const SPENDING_CATS = ['Food', 'Transport', 'Shopping', 'Bills', 'Education', 'Health', 'Fun', 'Other']
const INCOME_CATS = ['Salary', 'Gift', 'Side job', 'Other']

export default function Money() {
  const state = useStore()
  const { accounts, txns } = state.money
  const [form, setForm] = useState(null)
  const [filter, setFilter] = useState(null)
  const [budgetForm, setBudgetForm] = useState(null)
  const [accForm, setAccForm] = useState(null)
  const [reportMonth, setReportMonth] = useState(monthKey(new Date()))
  const [syncing, setSyncing] = useState(false)
  const [syncMsg, setSyncMsg] = useState('')

  const total = accounts.reduce((s, a) => s + balance(a, state), 0)
  const yyyymm = todayKey().slice(0, 7)
  const inc = monthTotal(state, 'income', yyyymm)
  const spent = monthTotal(state, 'spending', yyyymm)
  const byCat = monthByCategory(state, yyyymm)
  const max = Math.max(1, ...Object.values(byCat))

  const syncNow = async () => {
    setSyncing(true)
    setSyncMsg('')
    try {
      const n = await syncTransactions()
      setSyncMsg(n ? `Added ${n} transaction${n > 1 ? 's' : ''} from email` : 'No new transactions in this inbox')
    } catch (e) {
      setSyncMsg(e.message)
    } finally {
      setSyncing(false)
    }
  }

  const save = (e) => {
    e.preventDefault()
    const a = parseAmount(form.amount)
    if (!a || a <= 0) return alert('Amount must be greater than 0')
    const txn = { id: uid(), type: form.type, amount: a, accountId: form.accountId, category: form.category, note: form.note, date: form.date }
    if (form.type === 'transfer') {
      if (form.toAccountId && form.toAccountId === form.accountId) return alert('From and To accounts must differ')
      if (form.toAccountId) txn.toAccountId = form.toAccountId
      delete txn.category
    }
    if (form.id) {
      update(s => ({ ...s, money: { ...s.money, txns: s.money.txns.map(t => t.id === form.id ? txn : t) } }))
    } else {
      update(s => ({ ...s, money: { ...s.money, txns: [...s.money.txns, { ...txn, id: uid() }] } }))
    }
    setForm(null)
  }

  const del = (id) => {
    if (!confirm('Delete this transaction?')) return
    update(s => ({ ...s, money: { ...s.money, txns: s.money.txns.filter(t => t.id !== id) } }))
  }

  const addAcc = () => setAccForm({ id: null, name: '', balance: '' })
  const editAcc = (acc) => setAccForm({ id: acc.id, name: acc.name, balance: String(balance(acc, state)) })

  const saveAcc = (e) => {
    e.preventDefault()
    const name = accForm.name.trim()
    if (!name) return alert('Give the account a name')
    const typed = parseAmount(accForm.balance === '' ? '0' : accForm.balance)
    if (isNaN(typed)) return alert('Balance must be a number')
    update(s => ({
      ...s,
      money: {
        ...s.money,
        accounts: accForm.id
          ? s.money.accounts.map(a => a.id === accForm.id ? { ...a, name, start: startFor(a, s, typed) } : a)
          : [...s.money.accounts, { id: uid(), name, start: typed }],
      },
    }))
    setAccForm(null)
  }

  const delAcc = (acc) => {
    if (txns.some(t => t.accountId === acc.id || t.toAccountId === acc.id)) return alert('Cannot delete account with transactions')
    if (!confirm(`Delete account "${acc.name}"?`)) return
    update(s => ({ ...s, money: { ...s.money, accounts: s.money.accounts.filter(a => a.id !== acc.id) } }))
  }

  const filtered = filter ? txns.filter(t => t.accountId === filter || t.toAccountId === filter) : txns
  const byDay = {}
  filtered.forEach(t => {
    if (!byDay[t.date]) byDay[t.date] = []
    byDay[t.date].push(t)
  })
  const days = Object.keys(byDay).sort().reverse()

  return (
    <>
      <h1>Money</h1>

      <section className="card-flat mint">
        <div className="head-row">
          <h2>Total Balance</h2>
          <button className="pill ghost sm" onClick={addAcc}>+ Account</button>
        </div>
        <p className="big-num">{fmtRp(total)}</p>
        {accounts.map(a => {
          const bal = balance(a, state)
          return (
            <div key={a.id} className="acc-row">
              <span>{a.name}</span>
              <span className="acc-actions">
                <b className="nowrap">{fmtRp(bal)}</b>
                <button className="icon-btn small" aria-label={`Edit ${a.name}`} onClick={() => editAcc(a)}><Icon name="pencil" size="18" /></button>
                <button className="icon-btn small" aria-label={`Delete ${a.name}`} onClick={() => delAcc(a)}><Icon name="trash" size="18" /></button>
              </span>
            </div>
          )
        })}
      </section>

      {accounts.length > 0 && (
        <div className="money-actions">
          <button className="pill" onClick={() => setForm({ type: 'spending', accountId: accounts[0].id, category: SPENDING_CATS[0], note: '', date: todayKey(), amount: '' })}>+ Add transaction</button>
          {cloudOn && (
            <button className="pill ghost" disabled={syncing} onClick={syncNow}>
              {syncing ? 'Checking…' : 'Sync email'}
            </button>
          )}
        </div>
      )}
      {syncMsg && <p className="small muted sync-msg">{syncMsg}</p>}

      <section className="card-flat yellow">
        <h2>This month</h2>
        <div className="stat-grid">
          <div className="stat-cell"><p className="small muted">Income</p><p>{fmtRp(inc)}</p></div>
          <div className="stat-cell"><p className="small muted">Spending</p><p>{fmtRp(spent)}</p></div>
          <div className="stat-cell"><p className="small muted">Net</p><p>{fmtRp(inc - spent)}</p></div>
        </div>
        {Object.keys(byCat).length > 0 && (
          <>
            <h3 className="sub-h">Spending by category</h3>
            {Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => (
              <div key={cat} className="cat-row">
                <div className="split">
                  <span>{cat}</span><span className="nowrap">{fmtRp(amt)}</span>
                </div>
                <div className="bar" aria-hidden><span style={{ width: (amt / max * 100) + '%' }} /></div>
              </div>
            ))}
          </>
        )}
      </section>

      <BudgetsSection state={state} budgetForm={budgetForm} setBudgetForm={setBudgetForm} />
      <MonthlyReportSection state={state} reportMonth={reportMonth} setReportMonth={setReportMonth} />
      <h2 className="list-h">Transactions</h2>
      <div className="chip-row">
        <button className={'chip' + (filter === null ? ' on' : '')} onClick={() => setFilter(null)}>All</button>
        {accounts.map(a => <button key={a.id} className={'chip' + (filter === a.id ? ' on' : '')} onClick={() => setFilter(a.id)}>{a.name}</button>)}
      </div>

      {days.length === 0 && <p className="muted small empty">No transactions yet.</p>}
      {days.map(d => (
        <section key={d}>
          <h3 className="small">{new Date(d + 'T00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</h3>
          <ul className="list">
            {byDay[d].map(t => {
              const acc = accounts.find(a => a.id === t.accountId)
              const toAcc = t.toAccountId && accounts.find(a => a.id === t.toAccountId)
              return (
                <li key={t.id} className="list-row">
                  <div className="list-main">
                    <div className="list-top">
                      <span className="amt">{t.type === 'income' ? '+ ' : '- '}{fmtRp(t.amount)}</span>
                      <span className="small muted">{t.type === 'transfer' && toAcc ? `${acc?.name} → ${toAcc.name}` : acc?.name}</span>
                    </div>
                    {t.category && <span className="small">{t.category}</span>}
                    {t.note && <span className="small muted">{t.note}</span>}
                  </div>
                  <button className="icon-btn small" aria-label="Edit transaction" onClick={() => setForm({ ...t, amount: String(t.amount) })}><Icon name="pencil" size="18" /></button>
                  <button className="icon-btn small" aria-label="Delete transaction" onClick={() => del(t.id)}><Icon name="trash" size="18" /></button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}

      {form && (
        <div className="backdrop" onClick={() => setForm(null)}>
          <div className="viewer pad" onClick={e => e.stopPropagation()}>
            <h2>{form.id ? 'Edit' : 'Add'} transaction</h2>
            <form onSubmit={save} className="stack">
              <fieldset className="chips">
                <legend>Type</legend>
                {['income', 'spending', 'transfer'].map(t => (
                  <label key={t} className={'chip' + (form.type === t ? ' on' : '')}>
                    <input type="radio" checked={form.type === t} onChange={() => setForm({ ...form, type: t, category: t === 'spending' ? SPENDING_CATS[0] : t === 'income' ? INCOME_CATS[0] : '', toAccountId: t === 'transfer' ? accounts.find(a => a.id !== form.accountId)?.id : undefined })} />
                    {t === 'income' ? 'Income' : t === 'spending' ? 'Spending' : 'Transfer'}
                  </label>
                ))}
              </fieldset>
              <label className="field">
                Amount
                <input value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="e.g. 15rb, 1.3jt" />
              </label>
              <label className="field">
                {form.type === 'transfer' ? 'From account' : 'Account'}
                <select value={form.accountId} onChange={e => setForm({ ...form, accountId: e.target.value })} className="sel">
                  {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </label>
              {form.type === 'transfer' && (
                <label className="field">
                  To account
                  <select value={form.toAccountId || ''} onChange={e => setForm({ ...form, toAccountId: e.target.value })} className="sel">
                    {!form.toAccountId && <option value="">Not tracked in the app</option>}
                    {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </label>
              )}
              {form.type !== 'transfer' && (
                <fieldset className="chips">
                  <legend>Category</legend>
                  {(form.type === 'spending' ? SPENDING_CATS : INCOME_CATS).map(c => (
                    <label key={c} className={'chip' + (form.category === c ? ' on' : '')}>
                      <input type="radio" checked={form.category === c} onChange={() => setForm({ ...form, category: c })} />
                      {c}
                    </label>
                  ))}
                </fieldset>
              )}
              <label className="field">
                Date
                <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
              </label>
              <label className="field">
                Note (optional)
                <input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} />
              </label>
              <div className="row">
                <button type="button" className="pill ghost" onClick={() => setForm(null)}>Cancel</button>
                <button className="pill">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {accForm && (
        <div className="backdrop" onClick={() => setAccForm(null)}>
          <div className="viewer pad" onClick={e => e.stopPropagation()}>
            <h2>{accForm.id ? 'Edit account' : 'New account'}</h2>
            <form onSubmit={saveAcc} className="stack">
              <label className="field">
                Name
                <input value={accForm.name} onChange={e => setAccForm({ ...accForm, name: e.target.value })}
                  placeholder="Cash, BCA, GoPay…" />
              </label>
              <label className="field">
                {accForm.id ? 'Balance you have right now (Rp)' : 'Starting balance (Rp)'}
                <input value={accForm.balance} onChange={e => setAccForm({ ...accForm, balance: e.target.value })}
                  placeholder="e.g. 150rb, 1.3jt" inputMode="text" />
              </label>
              {accForm.id && (
                <p className="small muted">This sets the balance to what you type. Past transactions stay where they are.</p>
              )}
              <div className="row">
                <button type="button" className="pill ghost" onClick={() => setAccForm(null)}>Cancel</button>
                <button className="pill">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

function BudgetsSection({ state, budgetForm, setBudgetForm }) {
  const yyyymm = monthKey(new Date())
  const budgets = budgetStatus(state, yyyymm)
  const totalBudget = budgets.reduce((s, b) => s + b.amount, 0)
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0)

  const saveBudget = (e) => {
    e.preventDefault()
    const form = e.target.elements
    const amount = parseAmount(form.amount.value)
    if (!amount || amount <= 0) return alert('Amount must be > 0')
    const cat = form.category.value
    const existing = (state.money.budgets || []).find(b => b.category === cat)
    if (existing) {
      update(s => ({ ...s, money: { ...s.money, budgets: s.money.budgets.map(b => b.category === cat ? { ...b, amount } : b) } }))
    } else {
      update(s => ({ ...s, money: { ...s.money, budgets: [...(s.money.budgets || []), { id: uid(), category: cat, amount }] } }))
    }
    setBudgetForm(null)
  }

  const delBudget = (cat) => {
    if (!confirm(`Delete budget for ${cat}?`)) return
    update(s => ({ ...s, money: { ...s.money, budgets: s.money.budgets.filter(b => b.category !== cat) } }))
  }

  return (
    <>
      <section className="card-flat peach">
        <div className="head-row">
          <h2>Budgets</h2>
          <button className="pill ghost sm" onClick={() => setBudgetForm(true)}>+ Add</button>
        </div>
        {budgets.length === 0 && <p className="small muted">No budgets set for this month.</p>}
        {budgets.length > 0 && (
          <>
            <div className="stat-grid">
              <div className="stat-cell"><p className="small muted">Total budget</p><p>{fmtRp(totalBudget)}</p></div>
              <div className="stat-cell"><p className="small muted">Spent</p><p>{fmtRp(totalSpent)}</p></div>
            </div>
            {budgets.map(b => (
              <div key={b.category} className="budget-row">
                <div className="split">
                  <span>{b.category}</span>
                  <span className="acc-actions">
                    <span className="nowrap">{fmtRp(b.spent)} / {fmtRp(b.amount)}</span>
                    <button className="icon-btn small" aria-label={`Delete ${b.category} budget`} onClick={() => delBudget(b.category)}><Icon name="trash" size="18" /></button>
                  </span>
                </div>
                <div className={'bar track' + (b.state === 'ok' ? '' : ' ' + b.state)} role="img" aria-label={`${b.category}: ${b.pct}% of budget used`}><span style={{ width: Math.min(100, b.pct) + '%' }} /></div>
                {b.state === 'warn' && <p className="hint warn-text">Careful: {b.pct}% used</p>}
                {b.state === 'over' && <p className="hint over-text">Over budget by {fmtRp(b.spent - b.amount)}</p>}
              </div>
            ))}
          </>
        )}
      </section>
      {budgetForm && (
        <div className="backdrop" onClick={() => setBudgetForm(null)}>
          <div className="viewer pad" onClick={e => e.stopPropagation()}>
            <h2>Add budget</h2>
            <form onSubmit={saveBudget} className="stack">
              <label className="field">
                Category
                <select name="category" defaultValue={SPENDING_CATS[0]} className="sel">
                  {SPENDING_CATS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="field">
                Budget amount (Rp)
                <input name="amount" placeholder="e.g. 1.5jt" />
              </label>
              <div className="row">
                <button type="button" className="pill ghost" onClick={() => setBudgetForm(null)}>Cancel</button>
                <button className="pill">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

function MonthlyReportSection({ state, reportMonth, setReportMonth }) {
  const curr = monthReport(state, reportMonth)
  const prev = monthReport(state, prevMonth(reportMonth))
  // '↑12%' vs last month; when last month was 0 there is no %, just 'new'.
  const vs = (a, b) => {
    if (a === b) return '→ same'
    if (!b) return '↑ new'
    const p = Math.round(Math.abs((a - b) / b) * 100)
    return (a > b ? '↑' : '↓') + p + '%'
  }
  const [y, m] = reportMonth.split('-').map(Number)
  const currMonth = new Date(y, m - 1, 1)
  const thisMonth = monthKey(new Date())
  const nextMonth = monthKey(new Date(y, m, 1))

  return (
    <section className="card-flat lavender">
      <div className="head-row">
        <h2>Monthly report</h2>
        <div>
          <button className="icon-btn small" aria-label="Previous month" onClick={() => setReportMonth(prevMonth(reportMonth))}><Icon name="arrow-left" size="18" /></button>
          <button className="icon-btn small" aria-label="Next month" disabled={reportMonth >= thisMonth} onClick={() => setReportMonth(nextMonth)}><Icon name="arrow-right" size="18" /></button>
        </div>
      </div>
      <p className="small muted">{currMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</p>
      <div className="stack report">
        <div>
          <p className="small muted">Income</p>
          <p><b className="nowrap">{fmtRp(curr.income)}</b> <span className="small muted">{vs(curr.income, prev.income)} vs last month</span></p>
        </div>
        <div>
          <p className="small muted">Spending</p>
          <p><b className="nowrap">{fmtRp(curr.spending)}</b> <span className="small muted">{vs(curr.spending, prev.spending)} vs last month</span></p>
        </div>
        <div>
          <p className="small muted">Net</p>
          <p><b className="nowrap">{fmtRp(curr.net)}</b> <span className="small muted">(last month {fmtRp(prev.net)})</span></p>
        </div>
      </div>
      {(Object.keys(curr.byCat).length > 0 || Object.keys(prev.byCat).length > 0) && (
        <>
          <h3 className="sub-h">By category vs last month</h3>
          {[...new Set([...Object.keys(curr.byCat), ...Object.keys(prev.byCat)])].map(cat => [cat, curr.byCat[cat] || 0]).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => {
            const prevAmt = prev.byCat[cat] || 0
            return (
              <div key={cat} className="split">
                <span>{cat}</span>
                <span><span className="nowrap">{fmtRp(amt)}</span> <span className="muted">{vs(amt, prevAmt)} · last <span className="nowrap">{fmtRp(prevAmt)}</span></span></span>
              </div>
            )
          })}
        </>
      )}
    </section>
  )
}

