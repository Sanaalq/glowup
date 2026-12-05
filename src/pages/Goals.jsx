import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore, update, CATEGORIES } from '../store.js'
import { periodRange, goalProgress, activeGoals, manualDone } from '../goals.js'
import Icon from '../Icon.jsx'

const uid = () => Math.random().toString(36).slice(2, 10)

export default function Goals() {
  const state = useStore()
  const [form, setForm] = useState(null)
  const week = activeGoals(state, 'week')
  const month = activeGoals(state, 'month')

  const save = (e) => {
    e.preventDefault()
    const target = parseInt(form.target, 10)
    if (!form.title.trim() || !target || target < 1) return alert('Title and target (≥1) required')
    const g = { id: form.id || uid(), title: form.title.trim(), period: form.period, kind: form.kind, target, createdAt: form.createdAt || new Date().toISOString().split('T')[0] }
    if (form.kind === 'auto') {
      if (form.taskId) g.taskId = form.taskId
      else g.cat = form.cat
    }
    if (form.kind === 'manual') {
      g.note = form.note || ''
      if (form.done) { g.done = true; g.doneAt = form.doneAt }
    }
    if (form.id) {
      update(s => ({ ...s, goals: s.goals.map(x => x.id === form.id ? g : x) }))
    } else {
      update(s => ({ ...s, goals: [...s.goals, g] }))
    }
    setForm(null)
  }

  const del = (id) => {
    if (!confirm('Delete this goal?')) return
    update(s => ({ ...s, goals: s.goals.filter(g => g.id !== id) }))
  }

  const toggle = (goal) => {
    const done = manualDone(goal)
    update(s => ({ ...s, goals: s.goals.map(g => g.id === goal.id ? { ...g, done: !done, doneAt: !done ? new Date().toISOString().split('T')[0] : null } : g) }))
  }

  return (
    <>
      <h1>Target</h1>

      <GoalSection title="This week" goals={week} state={state} onEdit={setForm} onDel={del} onToggle={toggle} />
      <GoalSection title="This month" goals={month} state={state} onEdit={setForm} onDel={del} onToggle={toggle} />

      <button className="pill wide" onClick={() => setForm({ title: '', period: 'week', kind: 'auto', cat: 'gym', target: '4', note: '' })}>+ Add goal</button>

      {form && (
        <div className="backdrop" onClick={() => setForm(null)}>
          <div className="viewer pad" onClick={e => e.stopPropagation()}>
            <h2>{form.id ? 'Edit' : 'Add'} goal</h2>
            <form onSubmit={save} className="stack">
              <label className="field">
                Title
                <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Exercise 4x this week" />
              </label>
              <fieldset className="chips">
                <legend>Period</legend>
                {['week', 'month'].map(p => (
                  <label key={p} className={'chip' + (form.period === p ? ' on' : '')}>
                    <input type="radio" checked={form.period === p} onChange={() => setForm({ ...form, period: p })} />
                    {p === 'week' ? 'Week' : 'Month'}
                  </label>
                ))}
              </fieldset>
              <fieldset className="chips">
                <legend>Type</legend>
                {['auto', 'manual'].map(k => (
                  <label key={k} className={'chip' + (form.kind === k ? ' on' : '')}>
                    <input type="radio" checked={form.kind === k} onChange={() => setForm({ ...form, kind: k })} />
                    {k === 'auto' ? 'Auto from checklist' : 'Manual'}
                  </label>
                ))}
              </fieldset>
              {form.kind === 'auto' && (
                <>
                  <fieldset className="chips">
                    <legend>Count check-ins from</legend>
                    {CATEGORIES.map(c => (
                      <label key={c.id} className={'chip' + (form.cat === c.id && !form.taskId ? ' on' : '')}>
                        <input type="radio" checked={form.cat === c.id && !form.taskId} onChange={() => setForm({ ...form, cat: c.id, taskId: null })} />
                        {c.name}
                      </label>
                    ))}
                  </fieldset>
                  <label className="field">
                    Or pick a specific task (optional)
                    <select value={form.taskId || ''} onChange={e => setForm({ ...form, taskId: e.target.value || null })} className="sel">
                      <option value="">Any task in {CATEGORIES.find(c => c.id === form.cat)?.name}</option>
                      {state.tasks.filter(t => t.cat === form.cat).map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
                    </select>
                  </label>
                </>
              )}
              <label className="field">
                Target {form.kind === 'auto' ? '(days)' : ''}
                <input type="number" min="1" value={form.target} onChange={e => setForm({ ...form, target: e.target.value })} />
              </label>
              {form.kind === 'manual' && (
                <label className="field">
                  Note (optional)
                  <input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} />
                </label>
              )}
              <div className="row">
                <button type="button" className="pill ghost" onClick={() => setForm(null)}>Cancel</button>
                <button className="pill">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

function GoalSection({ title, goals, state, onEdit, onDel, onToggle }) {
  return (
    <section className="sect">
      <div className="sect-head"><h2>{title}</h2></div>
      {goals.length === 0 && <p className="muted small">No goals yet. Add one below.</p>}
      <ul className="list">
        {goals.map(g => {
          const prog = goalProgress(g, state)
          const manual = g.kind === 'manual'
          const done = manual && manualDone(g)
          return (
            <li key={g.id} className="list-row">
              <div className="list-main">
                <h3 className="list-title">{g.title}<span className="period-chip">{g.period === 'week' ? 'Week' : 'Month'}</span></h3>
                {manual ? (
                  <div>
                    <button className={'pill sm' + (done ? ' ghost' : '')} onClick={() => onToggle(g)}>
                      {done ? '✓ Done · Undo' : 'Mark done'}
                    </button>
                    {g.note && <p className="small muted">{g.note}</p>}
                  </div>
                ) : (
                  <>
                    <div className="split"><span>{prog.count}/{prog.target} days</span><span className="muted">{prog.pct}%</span></div>
                    <div className="bar" role="img" aria-label={`${prog.count} of ${prog.target} days done`}><span style={{ width: prog.pct + '%' }} /></div>
                  </>
                )}
              </div>
              <div className="list-actions">
                <button className="icon-btn small" aria-label={`Edit ${g.title}`} onClick={() => onEdit({ ...g, target: String(g.target) })}><Icon name="pencil" size="18" /></button>
                <button className="icon-btn small" aria-label={`Delete ${g.title}`} onClick={() => onDel(g.id)}><Icon name="trash" size="18" /></button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
