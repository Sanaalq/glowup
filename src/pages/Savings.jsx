import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore, update, todayKey, parseKey } from '../store.js'
import { fmtRp, goalProgress, parseAmount } from '../money.js'
import Icon from '../Icon.jsx'

const uid = () => Math.random().toString(36).slice(2, 10)

export default function Savings() {
  const state = useStore()
  const { goals, deposits } = state.money
  const [form, setForm] = useState(null)
  const [depForm, setDepForm] = useState(null)

  const save = (e) => {
    e.preventDefault()
    const target = parseAmount(form.target)
    if (!form.name.trim() || !target || target <= 0) return alert('Name and target are required')
    const goal = { id: form.id || uid(), name: form.name.trim(), target, deadline: form.deadline || null, note: form.note }
    if (form.id) {
      update(s => ({ ...s, money: { ...s.money, goals: s.money.goals.map(g => g.id === form.id ? goal : g) } }))
    } else {
      update(s => ({ ...s, money: { ...s.money, goals: [...s.money.goals, goal] } }))
    }
    setForm(null)
  }

  const del = (id) => {
    if (!confirm('Delete this goal and its deposit history?')) return
    update(s => ({ ...s, money: { ...s.money, goals: s.money.goals.filter(g => g.id !== id), deposits: s.money.deposits.filter(d => d.goalId !== id) } }))
  }

  const saveDep = (e) => {
    e.preventDefault()
    // Negative = withdrawal, so keep the sign.
    const amount = parseAmount(depForm.amount)
    if (!Number.isFinite(amount) || amount === 0) return alert('Enter an amount, e.g. 500rb (or -100rb to withdraw)')
    const dep = { id: depForm.id || uid(), goalId: depForm.goalId, amount, date: depForm.date, note: depForm.note }
    if (depForm.id) {
      update(s => ({ ...s, money: { ...s.money, deposits: s.money.deposits.map(d => d.id === depForm.id ? dep : d) } }))
    } else {
      update(s => ({ ...s, money: { ...s.money, deposits: [...s.money.deposits, dep] } }))
    }
    setDepForm(null)
  }

  const delDep = (id) => {
    if (!confirm('Delete this deposit?')) return
    update(s => ({ ...s, money: { ...s.money, deposits: s.money.deposits.filter(d => d.id !== id) } }))
  }

  return (
    <>
      <header className="topbar">
        <Link to="/" className="icon-btn" aria-label="Back to Home"><Icon name="arrow-left" size="22" /></Link>
        <h1>Savings Goals</h1>
      </header>

      {goals.length === 0 && <p className="muted small empty">No goals yet. Add one below!</p>}
      {goals.map(g => {
        const prog = goalProgress(g, state)
        const complete = prog.pct >= 100
        const deps = deposits.filter(d => d.goalId === g.id).sort((a, b) => b.date.localeCompare(a.date))
        const passed = g.deadline && g.deadline < todayKey()
        return (
          <section key={g.id} className={'card-flat ' + (complete ? 'mint' : 'lavender')}>
            <div className="head-row">
              <h2>{g.name}</h2>
              <div>
                <button className="icon-btn small" aria-label="Edit goal" onClick={() => setForm({ ...g, target: String(g.target), deadline: g.deadline || '' })}><Icon name="pencil" size="18" /></button>
                <button className="icon-btn small" aria-label="Delete goal" onClick={() => del(g.id)}><Icon name="trash" size="18" /></button>
              </div>
            </div>
            {g.note && <p className="small muted">{g.note}</p>}
            <div className="hint-gap">
              <div className="split">
                <span className="nowrap">{fmtRp(prog.saved)} / {fmtRp(g.target)}</span>
                <span className="muted">{prog.pct}%</span>
              </div>
              <div className="bar" role="img" aria-label={`${prog.pct}% saved`}><span style={{ width: prog.pct + '%' }} /></div>
            </div>
            {complete && <p className="hint ok-text">✓ Goal complete!</p>}
            {!complete && prog.remaining > 0 && <p className="small muted hint-gap">Remaining: <span className="nowrap">{fmtRp(prog.remaining)}</span></p>}
            {g.deadline && (
              <p className="small muted">
                Deadline: {parseKey(g.deadline).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                {!complete && prog.perMonth > 0 && <span className="hint block ink">Save <span className="nowrap">{fmtRp(prog.perMonth)}</span> per month to make it</span>}
                {passed && !complete && <span className="hint block over-text">Deadline passed</span>}
              </p>
            )}
            <button className="pill wide" onClick={() => setDepForm({ goalId: g.id, amount: '', date: todayKey(), note: '' })}>+ Add / withdraw money</button>
            {deps.length > 0 && (
              <>
                <h3 className="sub-h">History</h3>
                <ul className="list">
                  {deps.map(d => (
                    <li key={d.id} className="list-row">
                      <div className="list-main">
                        <div className="list-top">
                          <span className="amt">{d.amount > 0 ? '+ ' : '- '}{fmtRp(Math.abs(d.amount))}</span>
                          <span className="small muted">{parseKey(d.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                        </div>
                        {d.note && <span className="small muted">{d.note}</span>}
                      </div>
                      <button className="icon-btn small" aria-label="Delete deposit" onClick={() => delDep(d.id)}><Icon name="trash" size="18" /></button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )
      })}

      <button className="pill wide" onClick={() => setForm({ name: '', target: '', deadline: '', note: '' })}>+ Add goal</button>

      {form && (
        <div className="backdrop" onClick={() => setForm(null)}>
          <div className="viewer pad" onClick={e => e.stopPropagation()}>
            <h2>{form.id ? 'Edit' : 'Add'} goal</h2>
            <form onSubmit={save} className="stack">
              <label className="field">
                Goal name
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Emergency fund" />
              </label>
              <label className="field">
                Target amount (Rp)
                <input value={form.target} onChange={e => setForm({ ...form, target: e.target.value })} placeholder="e.g. 10jt" />
              </label>
              <label className="field">
                Deadline (optional)
                <input type="date" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} />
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

      {depForm && (
        <div className="backdrop" onClick={() => setDepForm(null)}>
          <div className="viewer pad" onClick={e => e.stopPropagation()}>
            <h2>{depForm.id ? 'Edit' : 'Add'} deposit</h2>
            <form onSubmit={saveDep} className="stack">
              <label className="field">
                Amount (Rp, negative to withdraw)
                <input value={depForm.amount} onChange={e => setDepForm({ ...depForm, amount: e.target.value })} placeholder="e.g. 500rb, or -100rb to withdraw" />
              </label>
              <label className="field">
                Date
                <input type="date" value={depForm.date} onChange={e => setDepForm({ ...depForm, date: e.target.value })} />
              </label>
              <label className="field">
                Note (optional)
                <input value={depForm.note} onChange={e => setDepForm({ ...depForm, note: e.target.value })} />
              </label>
              <div className="row">
                <button type="button" className="pill ghost" onClick={() => setDepForm(null)}>Cancel</button>
                <button className="pill">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
