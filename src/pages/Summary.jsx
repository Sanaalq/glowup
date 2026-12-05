import { useState } from 'react'
import { useStore, dayStats, daySummary, lastDays, todayKey, shiftDays, fmtDay, currentStreak, bestStreak } from '../store.js'
import { usePhotos, Thumbs, PhotoViewer } from '../PhotoParts.jsx'
import Icon, { CAT_ICON } from '../Icon.jsx'

export default function Summary() {
  const state = useStore()
  const { photos, error } = usePhotos()
  const [count, setCount] = useState(14)
  const [view, setView] = useState(null)
  const week = lastDays(7).map((d) => dayStats(state, todayKey(d)))
  const total = week.reduce((a, s) => a + s.total, 0)
  const weekPct = total ? Math.round((week.reduce((a, s) => a + s.done, 0) / total) * 100) : 0

  const now = new Date()
  const days = Array.from({ length: count }, (_, i) => shiftDays(now, -i))

  return (
    <>
      <h1>Summary</h1>
      <div className="stats">
        <div className="stat mint"><p className="big-num">{weekPct}%</p><p className="small">This week</p></div>
        <div className="stat yellow"><p className="big-num">{currentStreak(state)}</p><p className="small">Current streak</p></div>
        <div className="stat lavender"><p className="big-num">{bestStreak(state)}</p><p className="small">Best streak</p></div>
      </div>
      <p className="muted small">Streak = consecutive days with ≥80% of tasks done.</p>
      {error && <p role="alert" className="error">{error}</p>}

      <h2>History</h2>
      <ol className="history">
        {days.map((d, i) => {
          const key = todayKey(d)
          const s = daySummary(state, key)
          const pics = photos.filter((p) => todayKey(new Date(p.date)) === key)
          const label = i === 0 ? 'Today' : i === 1 ? 'Yesterday' : ''
          const title = <>{label && <b>{label} · </b>}{fmtDay(d)}</>
          if (!s.total && !pics.length) return <li key={key} className="muted small day-empty">{title} · nothing scheduled</li>
          return (
            <li key={key} className="card-flat day-card">
              <div className="day-head">
                <h3>{title}</h3>
                <span className="small">{s.total ? `${s.pct}% · ${s.done}/${s.total} done` : 'nothing scheduled'}</span>
              </div>
              {s.byCat.map(({ cat, done, missed }) => (
                <div key={cat.id} className="day-cat">
                  <p className="small"><b><Icon name={CAT_ICON[cat.id]} className="inline" />{cat.name}</b></p>
                  <ul>
                    {done.map((t) => <li key={t.id}>✓ {t.title}</li>)}
                    {missed.map((t) => <li key={t.id} className="muted">○ {t.title} <span className="tag-missed">{i === 0 ? 'to do' : 'missed'}</span></li>)}
                  </ul>
                </div>
              ))}
              {pics.length > 0 && <Thumbs list={pics} onOpen={setView} />}
            </li>
          )
        })}
      </ol>
      <button className="pill ghost more" onClick={() => setCount((c) => c + 14)}>Show more</button>
      <PhotoViewer photo={view} onClose={() => setView(null)} />
    </>
  )
}
