import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore, CATEGORIES, dayStats, currentStreak, todayKey } from '../store.js'
import { usePhotos, PhotoUpload, Thumbs, PhotoViewer } from '../PhotoParts.jsx'
import { fmtRp, balance, monthTotal, budgetStatus, goalProgress as savingsGoalProgress } from '../money.js'
import { activeGoals, goalProgress, manualDone } from '../goals.js'
import Icon, { CAT_ICON } from '../Icon.jsx'

export default function Home() {
  const state = useStore()
  const key = todayKey()
  const today = dayStats(state, key)
  const streak = currentStreak(state)
  return (
    <>
      <header className="home-head">
        <div>
          <h1>Today</h1>
          <p className="muted">{new Date().toLocaleDateString('en-GB', { weekday: 'long' })}, {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}</p>
        </div>
        <Link to="/settings" className="icon-btn" aria-label="Settings"><Icon name="settings" size="22" /></Link>
      </header>

      <section className="highlight" aria-label="Today's progress">
        <div>
          <p className="muted small">Today's progress</p>
          <p className="big-num">{today.pct}%</p>
          <p className="small">{today.done}/{today.total} tasks • {streak > 0 ? <><Icon name="flame" className="inline" />{`${streak}-day streak`}</> : 'Start a streak today'}</p>
        </div>
        <Ring pct={today.pct} />
      </section>

      <h2 className="prompt">What's on today?</h2>
      <div className="grid">
        {CATEGORIES.map((c) => {
          const s = dayStats(state, key, c.id)
          return (
            <Link key={c.id} to={`/c/${c.id}`} className={`card ${c.color}${s.total === 0 ? ' empty-cat' : ''}`}>
              <span className="card-icon" aria-hidden><Icon name={CAT_ICON[c.id]} size="28" /></span>
              <span className="card-title">{c.name}</span>
              <span className="card-count">{s.total === 0 ? 'No tasks today' : `${s.done}/${s.total} done`}</span>
              {s.total > 0 && <span className="bar" role="img" aria-label={`${s.done} of ${s.total} tasks done`}><span style={{ width: s.pct + '%' }} /></span>}
            </Link>
          )
        })}
      </div>

      <TargetsSection />

      <MoneySection />

      <TodayPhotos />
    </>
  )
}

function SectHead({ title, to, label = 'See all →' }) {
  return (
    <div className="sect-head">
      <h2>{title}</h2>
      <Link to={to}>{label}</Link>
    </div>
  )
}

function TargetsSection() {
  const state = useStore()
  const week = activeGoals(state, 'week')
  const show = week.slice(0, 3)
  const more = week.length - 3
  return (
    <section className="sect">
      <SectHead title="Targets" to="/goals" />
      <Link to="/goals" className="card-flat">
        {week.length === 0 && <p className="small muted">No weekly target yet — add one →</p>}
        {show.map(g => {
          const prog = goalProgress(g, state)
          const manual = g.kind === 'manual'
          const done = manual && manualDone(g)
          return (
            <div key={g.id} className="target-row">
              <div className="row-top">
                <span className="clamp2">{g.title}</span>
                <span>{manual ? (done ? '✓ Done' : 'To do') : `${prog.count}/${prog.target} days`}</span>
              </div>
              <span className="bar track" role="img" aria-label={manual ? (done ? 'Done' : 'Not done yet') : `${prog.count} of ${prog.target} days done`}>
                <span style={{ width: prog.pct + '%' }} />
              </span>
            </div>
          )
        })}
        {more > 0 && <p className="small more-line">+{more} more target{more !== 1 ? 's' : ''} →</p>}
      </Link>
    </section>
  )
}

function MoneySection() {
  const state = useStore()
  const { accounts, goals, wishlist } = state.money
  const total = accounts.reduce((s, a) => s + balance(a, state), 0)
  const yyyymm = todayKey().slice(0, 7)
  const spent = monthTotal(state, 'spending', yyyymm)
  const income = monthTotal(state, 'income', yyyymm)
  const topGoal = goals[0]
  const prog = topGoal && savingsGoalProgress(topGoal, state)
  const active = wishlist.filter(w => w.status === 'want' || w.status === 'waiting')
  const activeTotal = active.reduce((s, w) => s + w.price, 0)
  const budgets = budgetStatus(state, yyyymm)
  const over = budgets.filter(b => b.state === 'over')
  const warn = budgets.filter(b => b.state === 'warn')
  const alert = over.length === 1 ? `${over[0].category} over budget`
    : over.length > 1 ? `${over.length} budgets over the limit`
    : warn.length === 1 ? `${warn[0].category} near the limit`
    : warn.length > 1 ? `${warn.length} budgets near the limit` : null
  return (
    <section className="sect">
      <SectHead title="Money" to="/money" />
      <Link to="/money" className="card mint compact">
        <p className="small muted">Total balance</p>
        <p className="amt lg">{fmtRp(total)}</p>
        
        <div className="stat-grid">
          <div className="stat-cell"><p className="small muted">Income this month</p><p>{fmtRp(income)}</p></div>
          <div className="stat-cell"><p className="small muted">Spent this month</p><p>{fmtRp(spent)}</p></div>
        </div>
        {alert && <p className={'hint ' + (over.length ? 'over-text' : 'warn-text')}><Icon name="alert" className="inline" />{alert}</p>}
      </Link>
      <div className="tile-grid">
        <Link to="/savings" className="card lavender compact">
          <span className="card-icon sm" aria-hidden><Icon name="piggy" size="22" /></span>
          <span className="card-title">Savings</span>
          <span className="small muted">{prog ? topGoal.name : 'No goals yet'}</span>
          {prog && <span className="small amt">{prog.pct}% · {fmtRp(prog.saved)}</span>}
          {prog && <span className="bar" role="img" aria-label={`${prog.pct}% of ${topGoal.name} saved`}><span style={{ width: prog.pct + '%' }} /></span>}
        </Link>
        <Link to="/wishlist" className="card peach compact">
          <span className="card-icon sm" aria-hidden><Icon name="bag" size="22" /></span>
          <span className="card-title">Wishlist</span>
          <span className="small muted">{active.length ? `${active.length} active item${active.length !== 1 ? 's' : ''}` : 'Nothing yet'}</span>
          {activeTotal > 0 && <span className="small amt">{fmtRp(activeTotal)}</span>}
          {active[0] && <span className="small muted clamp1">Next: {active[0].name}</span>}
        </Link>
      </div>
    </section>
  )
}

function TodayPhotos() {
  const { photos, refresh, error, setError } = usePhotos()
  const [view, setView] = useState(null)
  const key = todayKey()
  const list = photos.filter((p) => todayKey(new Date(p.date)) === key)
  return (
    <section className="sect" aria-label="Today's photos">
      <SectHead title="Today's photos" to="/photos" />
      <div className="card-flat upload today-photos">
        <PhotoUpload onSaved={refresh} setError={setError} />
        {error && <p role="alert" className="error">{error}</p>}
        {list.length === 0 ? <p className="muted small">No photos yet today.</p> : <Thumbs list={list} onOpen={setView} />}
        <PhotoViewer photo={view} onClose={() => setView(null)} />
      </div>
    </section>
  )
}

function Ring({ pct }) {
  const r = 34, c = 2 * Math.PI * r
  return (
    <svg width="84" height="84" viewBox="0 0 84 84" role="img" aria-label={`${pct}% done`}>
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--color-ink-12)" strokeWidth="10" />
      <circle cx="42" cy="42" r={r} fill="none" stroke="var(--color-ink)" strokeWidth="10" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 42 42)" />
    </svg>
  )
}
