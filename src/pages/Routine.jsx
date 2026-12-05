import { useState } from 'react'
import { useStore, CATEGORIES, ALL_DAYS, addTask, updateTask, removeTask, removeTaskDay } from '../store.js'
import DayPicker, { DAY_SHORT, DAY_LONG, MON_FIRST } from '../DayPicker.jsx'
import Icon, { CAT_ICON } from '../Icon.jsx'

const daysText = (days = ALL_DAYS) =>
  days.length === 7 ? 'Every day' : MON_FIRST.filter((d) => days.includes(d)).map((d) => DAY_SHORT[d]).join(', ')

function CatChips({ value, onChange, name }) {
  return (
    <fieldset className="chips">
      <legend>Category</legend>
      {CATEGORIES.map((c) => (
        <label key={c.id} className={'chip ' + (value === c.id ? 'on' : '')}>
          <input type="radio" name={name} value={c.id} checked={value === c.id} onChange={() => onChange(c.id)} />
          <Icon name={CAT_ICON[c.id]} className="inline" />{c.name}
        </label>
      ))}
    </fieldset>
  )
}

export default function Routine() {
  const { tasks } = useStore()
  const [day, setDay] = useState(new Date().getDay())
  const [editing, setEditing] = useState(null) // { id, title, cat, days } of the one open edit form
  const [cat, setCat] = useState(CATEGORIES[0].id)
  const [title, setTitle] = useState('')
  const [days, setDays] = useState([day])
  const dayName = DAY_LONG[day]

  const pickDay = (d) => { setDay(d); setDays([d]); setEditing(null) }

  const add = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    addTask(cat, title, days)
    setTitle('')
    setDays([day])
  }

  const save = (e) => {
    e.preventDefault()
    updateTask(editing.id, editing)
    setEditing(null)
  }

  const delDay = (t) => {
    const last = (t.days || ALL_DAYS).length === 1
    const msg = last ? `This is its last day. Delete "${t.title}" permanently?` : `Remove "${t.title}" from ${dayName}?`
    if (confirm(msg)) removeTaskDay(t.id, day)
  }

  const groups = CATEGORIES.map((c) => ({ c, items: tasks.filter((t) => t.cat === c.id && (!t.days || t.days.includes(day))) }))
    .filter((g) => g.items.length)

  return (
    <div>
      <h1>Routine</h1>
      <div className="day-row" role="group" aria-label="Choose day">
        {MON_FIRST.map((d) => (
          <button key={d} type="button" className={'chip' + (d === day ? ' on' : '')} aria-pressed={d === day}
            aria-label={DAY_LONG[d]} onClick={() => pickDay(d)}>{DAY_SHORT[d]}</button>
        ))}
      </div>

      <h2>{dayName} routine</h2>
      {groups.length === 0 && <p className="muted empty">No routines on this day yet.</p>}
      {groups.map(({ c, items }) => (
        <section key={c.id}>
          <h3 className="small"><Icon name={CAT_ICON[c.id]} className="inline" />{c.name}</h3>
          <ul className="tasks">
            {items.map((t) => editing?.id === t.id ? (
              <li key={t.id} className={'routine ' + c.color}>
                <form className="edit-form" onSubmit={save} aria-label={`Edit ${t.title}`}>
                  <label className="field">
                    Routine name
                    <input autoFocus value={editing.title} maxLength={80}
                      onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
                  </label>
                  <CatChips name={'edit-cat-' + t.id} value={editing.cat} onChange={(v) => setEditing({ ...editing, cat: v })} />
                  <DayPicker value={editing.days} onChange={(v) => setEditing({ ...editing, days: v })} label={`Days for ${t.title}`} />
                  <div className="row">
                    <button type="button" className="text-danger"
                      onClick={() => confirm(`Delete "${t.title}" permanently?`) && (removeTask(t.id), setEditing(null))}>Delete permanently</button>
                    <button type="button" className="pill ghost" onClick={() => setEditing(null)}>Cancel</button>
                    <button className="pill" disabled={!editing.title.trim()}>Save</button>
                  </div>
                </form>
              </li>
            ) : (
              <li key={t.id} className={'routine ' + c.color}>
                <div className="routine-main">
                  <span>{t.title}</span>
                  <span className="small muted">{daysText(t.days)}</span>
                </div>
                <button className="icon-btn small" aria-label={`Edit ${t.title}`}
                  onClick={() => setEditing({ id: t.id, title: t.title, cat: t.cat, days: t.days || ALL_DAYS })}><Icon name="pencil" size="18" /></button>
                <button className="icon-btn small" aria-label={`Remove ${t.title} from ${dayName}`} onClick={() => delDay(t)}><Icon name="trash" size="18" /></button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <form className="card-flat add-routine" onSubmit={add}>
        <h2>Add routine</h2>
        <CatChips name="add-cat" value={cat} onChange={setCat} />
        <label className="field">
          Routine name
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Stretch 10 min" maxLength={80} />
        </label>
        <p className="small muted">Days</p>
        <DayPicker value={days} onChange={setDays} label="Days for the new routine" />
        <div className="row">
          <button className="pill" disabled={!title.trim()}>Add</button>
        </div>
      </form>
    </div>
  )
}
