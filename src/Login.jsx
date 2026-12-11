import { useState } from 'react'
import { signIn, sendCode } from './cloud.js'

// The whole login: one password. The account's email lives in VITE_APP_EMAIL, and there is
// no sign-up — the single Supabase user is created once, outside the app.
export default function Login() {
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    const { error: err } = await signIn(pw)
    if (err) setError(err.message === 'Invalid login credentials' ? 'Wrong password.' : err.message)
    setBusy(false)
  }

  const mailMe = async () => {
    setBusy(true); setError('')
    const { error: err } = await sendCode()
    if (err) setError(err.message); else setSent(true)
    setBusy(false)
  }

  return (
    <main className="content">
      <section className="card-flat lavender stack">
        <h1>GlowUp</h1>
        <p className="small muted">Your own space. Enter your password to open it.</p>
        <form onSubmit={submit} className="stack">
          <label className="field">
            Password
            <input type="password" value={pw} onChange={(e) => setPw(e.target.value)}
              autoComplete="current-password" autoFocus />
          </label>
          <button className="pill wide" disabled={busy || !pw}>Open</button>
        </form>
        {error && <p role="alert" className="error small">{error}</p>}
        <button className="pill ghost sm" onClick={mailMe} disabled={busy}>
          {sent ? 'Link sent — check your email' : 'Forgot password? Email me a link'}
        </button>
      </section>
    </main>
  )
}
