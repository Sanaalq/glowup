import { useState, useEffect } from 'react'
import { resetAll, getState, todayKey, useStore, getSyncedAt } from '../store.js'
import { clearPhotos } from '../photos.js'
import { getTheme, setTheme } from '../theme.js'
import { configured, getUser, sendCode, verifyCode, signOut, onAuthChange } from '../cloud.js'
import { Link } from 'react-router-dom'
import Icon from '../Icon.jsx'

const THEMES = [
  { id: 'system', label: 'System' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
]

const fmtSync = (iso) => iso
  ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  : ''

function SyncCard() {
  useStore() // re-render when a push lands and the marker moves
  const [user, setUser] = useState(null)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getUser().then(setUser)
    return onAuthChange(setUser)
  }, [])

  const run = async (fn) => {
    setBusy(true)
    setError('')
    try { await fn() } catch (e) { setError(e.message || 'Something went wrong. Try again.') }
    setBusy(false)
  }

  const request = () => run(async () => {
    const { error: err } = await sendCode(email.trim())
    if (err) throw err
    setSent(true)
  })

  const verify = () => run(async () => {
    const { error: err } = await verifyCode(email.trim(), code.trim())
    if (err) throw err
    setCode('')
  })

  if (!configured) return (
    <section className="card-flat plain stack">
      <h2>Sync</h2>
      <p className="small muted">Cloud sync is not set up. Add your Supabase URL and anon key to enable it — everything stays on this device until then.</p>
    </section>
  )

  if (user) return (
    <section className="card-flat lavender stack">
      <h2>Sync</h2>
      <p className="small">Signed in as <b>{user.email}</b>.</p>
      <p className="small muted">{getSyncedAt() ? `Last synced ${fmtSync(getSyncedAt())}.` : 'Waiting for the first sync.'}</p>
      <button className="pill ghost" onClick={() => run(signOut)} disabled={busy}>Sign out</button>
    </section>
  )

  return (
    <section className="card-flat lavender stack">
      <h2>Sync</h2>
      <p className="small">Sign in with your email to keep tasks and photos on all your devices. We email you a code, no password.</p>
      <label className="field">
        Email
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
          autoComplete="email" aria-invalid={!!error && !sent} />
      </label>
      <button className="pill" onClick={request} disabled={busy || !email.trim()}>Send code</button>

      {sent && (
        <>
          <label className="field">
            Code from email
            <input inputMode="numeric" maxLength={10} value={code} autoComplete="one-time-code"
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="123456" aria-invalid={!!error} />
          </label>
          {/* Supabase projects can issue 6-10 digit codes (this one sends 8); the copy above still reads fine */}
          <button className="pill" onClick={verify} disabled={busy || code.length < 6}>Verify</button>
        </>
      )}

      {error && <p role="alert" className="error small">{error}</p>}
      {sent && !error && <p className="small muted">Code sent. It expires in about an hour.</p>}
    </section>
  )
}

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

      <SyncCard />
    </>
  )
}
