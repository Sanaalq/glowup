import { useState } from 'react'
import { signIn, sendCode, verifyCode } from './cloud.js'

const EMAIL_KEY = 'glowup:email'
const normal = (v) => v.trim().toLowerCase()

// One account, one password. The address is asked for once and then remembered on this
// browser, so every later visit is just a password (or a code by mail if it is forgotten).
export default function Login() {
  const stored = localStorage.getItem(EMAIL_KEY) || ''
  const [email, setEmail] = useState(stored)
  const [showEmail, setShowEmail] = useState(!stored)
  const [pw, setPw] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const remember = () => { const e = normal(email); localStorage.setItem(EMAIL_KEY, e); return e }

  const submit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !pw) return
    setBusy(true); setError('')
    const { error: err } = await signIn(remember(), pw)
    if (err) setError(err.message === 'Invalid login credentials' ? 'Wrong email or password.' : err.message)
    setBusy(false)
  }

  const mailMe = async () => {
    if (!email.trim()) { setShowEmail(true); setError('Type your email first.'); return }
    setBusy(true); setError('')
    const { error: err } = await sendCode(remember())
    if (err) setError(err.message); else setSent(true)
    setBusy(false)
  }

  const submitCode = async (e) => {
    e.preventDefault()
    if (!code.trim()) return
    setBusy(true); setError('')
    const { error: err } = await verifyCode(normal(email), code.trim())
    if (err) setError('That code is wrong or already used. Ask for a new one.')
    setBusy(false)
  }

  return (
    <main className="content">
      <section className="card-flat lavender stack">
        <h1>GlowUp</h1>
        <p className="small muted">Your own space. Sign in to open it.</p>

        <form onSubmit={sent ? submitCode : submit} className="stack">
          {showEmail && (
            <label className="field">
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                autoComplete="username" autoFocus={!stored} />
            </label>
          )}

          {sent ? (
            <>
              <p className="small muted">Sent. Open the link in that email — this page signs you in by itself. The code field is only if the email shows one.</p>
              <label className="field">
                Code
                <input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)}
                  autoComplete="one-time-code" autoFocus placeholder="if the email shows a code" />
              </label>
              <button className="pill wide" disabled={busy || !code.trim()}>Sign in</button>
            </>
          ) : (
            <>
              <label className="field">
                Password
                <input type="password" value={pw} onChange={(e) => setPw(e.target.value)}
                  autoComplete="current-password" autoFocus={!!stored} />
              </label>
              <button className="pill wide" disabled={busy || !pw || !email.trim()}>Open</button>
            </>
          )}
        </form>

        {error && <p role="alert" className="error small">{error}</p>}

        <button className="pill ghost sm" onClick={mailMe} disabled={busy}>
          {sent ? 'Send a new code' : 'Forgot password? Email me a code'}
        </button>
        {!showEmail && (
          <button className="pill ghost sm" onClick={() => { setShowEmail(true); setSent(false) }}>
            Use a different account
          </button>
        )}
      </section>
    </main>
  )
}
