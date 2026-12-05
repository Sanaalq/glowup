import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore, update, todayKey, parseKey } from '../store.js'
import { parseAmount, fmtRp, wishlistReady, wishlistDaysLeft, goalProgress, wishlistMonthly, balance } from '../money.js'
import Icon from '../Icon.jsx'

const uid = () => Math.random().toString(36).slice(2, 10)
const PRIORITIES = ['Need', 'Want', 'Later']

export default function Wishlist() {
  const state = useStore()
  const { wishlist, goals, accounts } = state.money
  const [form, setForm] = useState(null)
  const [filter, setFilter] = useState('active')
  const [buyModal, setBuyModal] = useState(null)

  const save = (e) => {
    e.preventDefault()
    const price = parseAmount(form.price)
    if (!form.name.trim() || !price || price <= 0) return alert('Name and price are required')
    let link = (form.link || '').trim()
    if (link && !/^https?:\/\//i.test(link)) link = ''
    const item = { id: form.id || uid(), name: form.name.trim(), link, price, priority: form.priority, store: form.store, note: form.note, status: form.status || 'waiting', addedAt: form.addedAt || todayKey(), goalId: form.goalId || null, targetDate: form.targetDate || null }
    if (form.id) {
      update(s => ({ ...s, money: { ...s.money, wishlist: s.money.wishlist.map(w => w.id === form.id ? item : w) } }))
    } else {
      update(s => ({ ...s, money: { ...s.money, wishlist: [...s.money.wishlist, item] } }))
    }
    setForm(null)
  }

  const del = (id) => {
    if (!confirm('Delete this item?')) return
    update(s => ({ ...s, money: { ...s.money, wishlist: s.money.wishlist.filter(w => w.id !== id) } }))
  }

  const buy = (item) => {
    if (accounts.length === 0) return alert('Add an account in Money first')
    setBuyModal(item)
  }

  const confirmBuy = (item, accId, date) => {
    const acc = accounts.find(a => a.id === accId)
    const bal = balance(acc, state)
    if (bal < item.price) {
      if (!confirm(`${acc.name} has ${fmtRp(bal)}, less than ${fmtRp(item.price)}. Continue?`)) return
    }
    const txn = { id: uid(), type: 'spending', amount: item.price, accountId: accId, category: 'Shopping', note: item.name, date }
    update(s => ({ ...s, money: { ...s.money, wishlist: s.money.wishlist.map(w => w.id === item.id ? { ...w, status: 'bought' } : w), txns: [...s.money.txns, txn] } }))
    setBuyModal(null)
  }

  const drop = (item) => {
    if (!confirm(`Drop "${item.name}"?`)) return
    update(s => ({ ...s, money: { ...s.money, wishlist: s.money.wishlist.map(w => w.id === item.id ? { ...w, status: 'dropped' } : w) } }))
  }

  const makeGoal = (item) => {
    const goal = { id: uid(), name: item.name, target: item.price, deadline: null, note: `Goal for ${item.name}` }
    update(s => ({ ...s, money: { ...s.money, goals: [...s.money.goals, goal], wishlist: s.money.wishlist.map(w => w.id === item.id ? { ...w, goalId: goal.id } : w) } }))
  }

  const filtered = wishlist.filter(w => filter === 'active' ? (w.status === 'want' || w.status === 'waiting') : w.status === filter)
  const activeTotal = wishlist.filter(w => w.status === 'want' || w.status === 'waiting').reduce((s, w) => s + w.price, 0)

  return (
    <>
      <header className="topbar">
        <Link to="/" className="icon-btn" aria-label="Back to Home"><Icon name="arrow-left" size="22" /></Link>
        <h1>Wishlist</h1>
      </header>

      <section className="card-flat peach">
        <h2>Active wishlist total</h2>
        <p className="big-num">{fmtRp(activeTotal)}</p>
      </section>

      <div className="chip-row">
        <button className={'chip' + (filter === 'active' ? ' on' : '')} onClick={() => setFilter('active')}>Active</button>
        <button className={'chip' + (filter === 'bought' ? ' on' : '')} onClick={() => setFilter('bought')}>Bought</button>
        <button className={'chip' + (filter === 'dropped' ? ' on' : '')} onClick={() => setFilter('dropped')}>Dropped</button>
      </div>

      {filtered.length === 0 && <p className="muted small empty">No items here yet.</p>}
      {filtered.map(w => {
        const ready = wishlistReady(w)
        const daysLeft = wishlistDaysLeft(w)
        const goal = w.goalId && goals.find(g => g.id === w.goalId)
        const prog = goal && goalProgress(goal, state)
        const monthly = wishlistMonthly(w, state)
        return (
          <section key={w.id} className="card-flat plain">
            <div className="head-row">
              <h2>{w.name}</h2>
              <div>
                <button className="icon-btn small" aria-label={`Edit ${w.name}`} onClick={() => setForm(w)}><Icon name="pencil" size="18" /></button>
                <button className="icon-btn small" aria-label={`Delete ${w.name}`} onClick={() => del(w.id)}><Icon name="trash" size="18" /></button>
              </div>
            </div>
            <p className="amt">{fmtRp(w.price)}</p>
            <div className="chip-wrap">
              <span className="chip tag-chip soft">{w.priority}</span>
              {w.store && <span className="chip tag-chip">{w.store}</span>}
              {w.status === 'bought' && <span className="chip tag-chip soft">✓ Bought</span>}
              {w.status === 'dropped' && <span className="chip tag-chip grey">Dropped</span>}
            </div>
            {w.note && <p className="small muted hint-gap">{w.note}</p>}
            {w.link && <a href={w.link} target="_blank" rel="noopener noreferrer" className="small link hint block">View link →</a>}
            {w.status === 'waiting' && !ready && <p className="hint">Wait {daysLeft} more day{daysLeft !== 1 ? 's' : ''} before buying</p>}
            {w.status === 'waiting' && ready && <p className="hint ok-text">Ready to decide</p>}
            {monthly && !monthly.passed && <p className="hint">Save <span className="nowrap">{fmtRp(monthly.perMonth)}</span> per month to buy by {parseKey(w.targetDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>}
            {monthly && monthly.passed && <p className="hint over-text">Target date passed</p>}
            {goal && prog && (
              <div className="sub-card">
                <p className="hint">Savings goal: {goal.name}</p>
                <div className="split">
                  <span className="nowrap">{fmtRp(prog.saved)} / {fmtRp(goal.target)}</span>
                  <span>{prog.pct}%</span>
                </div>
                <div className="bar" role="img" aria-label={`${prog.pct}% saved`}><span style={{ width: prog.pct + '%' }} /></div>
              </div>
            )}
            {w.status !== 'bought' && w.status !== 'dropped' && (
              <div className="btn-row">
                {ready && <button className="pill" onClick={() => buy(w)}>Mark bought</button>}
                <button className="pill ghost" onClick={() => drop(w)}>Drop</button>
                {!goal && <button className="pill ghost" onClick={() => makeGoal(w)}>Make goal</button>}
              </div>
            )}
          </section>
        )
      })}

      <button className="pill wide" onClick={() => setForm({ name: '', link: '', price: '', priority: 'Want', store: '', note: '', status: 'waiting', addedAt: todayKey(), targetDate: '' })}>+ Add item</button>

      {form && (
        <div className="backdrop" onClick={() => setForm(null)}>
          <div className="viewer pad" onClick={e => e.stopPropagation()}>
            <h2>{form.id ? 'Edit' : 'Add'} item</h2>
            <form onSubmit={save} className="stack">
              <label className="field">
                Item name
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Wireless headphones" />
              </label>
              <label className="field">
                Price (Rp)
                <input value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="e.g. 500rb" />
              </label>
              <fieldset className="chips">
                <legend>Priority</legend>
                {PRIORITIES.map(p => (
                  <label key={p} className={'chip' + (form.priority === p ? ' on' : '')}>
                    <input type="radio" checked={form.priority === p} onChange={() => setForm({ ...form, priority: p })} />
                    {p}
                  </label>
                ))}
              </fieldset>
              <label className="field">
                Store / marketplace (optional)
                <input value={form.store} onChange={e => setForm({ ...form, store: e.target.value })} placeholder="e.g. Tokopedia" />
              </label>
              <label className="field">
                Link (optional)
                <input value={form.link} onChange={e => setForm({ ...form, link: e.target.value })} placeholder="https://..." />
              </label>
              <label className="field">
                Note (optional)
                <input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} />
              </label>
              <label className="field">
                Target date (optional)
                <input type="date" value={form.targetDate || ''} onChange={e => setForm({ ...form, targetDate: e.target.value })} />
              </label>
              <div className="row">
                <button type="button" className="pill ghost" onClick={() => setForm(null)}>Cancel</button>
                <button className="pill">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {buyModal && (
        <div className="backdrop" onClick={() => setBuyModal(null)}>
          <div className="viewer pad" onClick={e => e.stopPropagation()}>
            <h2>Mark "{buyModal.name}" as bought</h2>
            <form onSubmit={e => { e.preventDefault(); confirmBuy(buyModal, e.target.account.value, e.target.date.value) }} className="stack">
              <label className="field">
                Pay from account
                <select name="account" defaultValue={accounts[0]?.id} className="sel">
                  {accounts.map(a => <option key={a.id} value={a.id}>{a.name} ({fmtRp(balance(a, state))})</option>)}
                </select>
              </label>
              <label className="field">
                Date
                <input type="date" name="date" defaultValue={todayKey()} />
              </label>
              <div className="row">
                <button type="button" className="pill ghost" onClick={() => setBuyModal(null)}>Cancel</button>
                <button className="pill">Confirm</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
