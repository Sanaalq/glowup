import { useState } from 'react'
import { useParams, useNavigate, Navigate, Link } from 'react-router-dom'
import { useStore, CATEGORIES, todayKey, toggleTask, addTask, removeTask, dayStats, scheduledOn } from '../store.js'
import Icon, { CAT_ICON } from '../Icon.jsx'

export default function Category() {
  const { id } = useParams()
  const nav = useNavigate()
  const state = useStore()
  const [title, setTitle] = useState('')
  const cat = CATEGORIES.find((c) => c.id === id)
  if (!cat) return <Navigate to="/" replace />

  const today = new Date()
  const key = todayKey(today)
  const done = new Set(state.logs[key] || [])
  const tasks = state.tasks.filter((t) => t.cat === id)
  const s = dayStats(state, key, id)

  const submit = (e) => {
    e.preventDefault()
    addTask(id, title)
    setTitle('')
  }

  return (
    <div className="detail">
      <header className="topbar">
        <button className="icon-btn" aria-label="Back" onClick={() => nav(-1)}><Icon name="arrow-left" size="22" /></button>
        <h1><Icon name={CAT_ICON[cat.id]} className="inline" />{cat.name}</h1>
      </header>
      <p className="muted">Today: {s.done}/{s.total} done</p>
      <Link to="/routine" className="small link">Edit schedule in Routine →</Link>

      <ul className="tasks">
        {tasks.length === 0 && <li className="muted empty">No tasks yet. Add one below!</li>}
        {tasks.map((t) => {
          const on = scheduledOn(t, today)
          return (
            <li key={t.id} className={'task ' + cat.color + (on ? (done.has(t.id) ? ' done' : '') : ' off')}>
              {on ? (
                <button className="task-main" aria-pressed={done.has(t.id)} onClick={() => toggleTask(t.id)}>
                  <span className="check" aria-hidden>{done.has(t.id) ? <Icon name="check" size="18" /> : ''}</span>
                  <span>{t.title}</span>
                </button>
              ) : (
                <div className="task-main">
                  <span className="check" aria-hidden>–</span>
                  <span>{t.title} <span className="small muted">· Not scheduled today</span></span>
                </div>
              )}
              <button className="icon-btn small" aria-label={`Delete ${t.title}`}
                onClick={() => confirm(`Delete "${t.title}"?`) && removeTask(t.id)}><Icon name="trash" size="18" /></button>
            </li>
          )
        })}
      </ul>

      <form className="input-bar" onSubmit={submit}>
        <label className="sr-only" htmlFor="new-task">New task</label>
        <input id="new-task" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add a new task…" maxLength={80} />
        <button className="send" aria-label="Add task" disabled={!title.trim()}><Icon name="arrow-up" size="22" /></button>
      </form>
    </div>
  )
}
