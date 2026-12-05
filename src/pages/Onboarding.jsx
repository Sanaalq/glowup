import { useNavigate } from 'react-router-dom'
import { finishOnboarding } from '../store.js'
import Icon from '../Icon.jsx'

export default function Onboarding() {
  const nav = useNavigate()
  const start = () => { finishOnboarding(); nav('/') }
  return (
    <div className="onboarding">
      <div className="hero" aria-hidden>
        <div className="blob" />
        <span className="tag t1"><Icon name="dumbbell" className="inline" />Exercise</span>
        <span className="tag t2"><Icon name="book" className="inline" />Learn</span>
        <span className="tag t3"><Icon name="sparkle" className="inline" />Skincare</span>
        <span className="tag t4"><Icon name="leaf" className="inline" />Nutrition</span>
      </div>
      <h1>Glow up every day, <span className="hl">one small step</span> at a time.</h1>
      <p className="muted">Track exercise, learning, habits, skincare and nutrition in one place.</p>
      <button className="pill big" onClick={start}>
        Get started <span className="arrow" aria-hidden><Icon name="arrow-right" size="22" /></span>
      </button>
    </div>
  )
}
