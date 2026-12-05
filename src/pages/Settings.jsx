import { useState } from 'react'
import { resetAll, getState, todayKey } from '../store.js'
import { clearPhotos } from '../photos.js'
import { getTheme, setTheme } from '../theme.js'
import { Link } from 'react-router-dom'
import Icon from '../Icon.jsx'

const THEMES = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
]

export default function Settings() {
  const [theme, setThemeState] = useState(getTheme)

  const choose = (id) => {
    setTheme(id)
    setThemeState(id)
  }

  const exportData = () => {
    const { tasks, logs, money, goals } = getState()
    const blob = new Blob([JSON.stringify({ app: 'glowup', exportedAt: new Date().toISOString(), tasks, logs, money, goals }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `glowup-${todayKey()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  const reset = async () => {
    if (!confirm('Delete ALL data (tasks, history, photos)? This cannot be undone.')) return
    try { await clearPhotos() } catch { /* photo DB may not exist yet */ }
    resetAll() // onboarded becomes false -> app shows onboarding
  }

  return (
    <>
      <header className="topbar">
        <Link to="/" className="icon-btn" aria-label="Back to Home"><Icon name="arrow-left" size="22" /></Link>
        <h1>Settings</h1>
      </header>

      <section className="card-flat stack">
        <h2>Appearance</h2>
        <p className="small">Follow your device, or pick a theme.</p>
        <div className="chips" role="group" aria-label="Theme">
          {THEMES.map((t) => (
            <button
              key={t.id}
              className={`chip${theme === t.id ? ' on' : ''}`}
              aria-pressed={theme === t.id}
              onClick={() => choose(t.id)}
            >{t.label}</button>
          ))}
        </div>
      </section>

      <section className="card-flat lavender stack">
        <h2>Export data</h2>
        <p className="small">Download your tasks & checklist history as a JSON file. <b>Photos are not included</b> (they stay in this browser only).</p>
        <button className="pill" onClick={exportData}><Icon name="download" />Export JSON</button>
      </section>

      <section className="card-flat danger-soft stack">
        <h2>Reset data</h2>
        <p className="small">Delete all tasks, history and photos on this device.</p>
        <button className="pill danger" onClick={reset}>Reset all data</button>
      </section>
    </>
  )
}
