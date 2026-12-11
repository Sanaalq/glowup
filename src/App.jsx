import { useState, useEffect } from 'react'
import { Routes, Route, NavLink, Navigate } from 'react-router-dom'
import { useStore } from './store.js'
import { configured, getUser, onAuthChange } from './cloud.js'
import Login from './Login.jsx'
import Onboarding from './pages/Onboarding.jsx'
import Home from './pages/Home.jsx'
import Category from './pages/Category.jsx'
import Summary from './pages/Summary.jsx'
import Photos from './pages/Photos.jsx'
import Settings from './pages/Settings.jsx'
import Routine from './pages/Routine.jsx'
import Money from './pages/Money.jsx'
import Savings from './pages/Savings.jsx'
import Wishlist from './pages/Wishlist.jsx'
import Goals from './pages/Goals.jsx'
import Icon from './Icon.jsx'

export default function App() {
  const { onboarded } = useStore()
  const [user, setUser] = useState(configured ? undefined : null)
  useEffect(() => {
    if (!configured) return
    getUser().then(setUser)
    return onAuthChange(setUser)
  }, [])
  if (user === undefined) return null // reading the stored session, do not flash the login
  if (configured && !user) return <div className="app"><Login /></div>
  if (!onboarded) return <div className="app"><Onboarding /></div>

  return (
    <div className="app">
      <main className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/c/:id" element={<Category />} />
          <Route path="/summary" element={<Summary />} />
          <Route path="/routine" element={<Routine />} />
          <Route path="/photos" element={<Photos />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/money" element={<Money />} />
          <Route path="/savings" element={<Savings />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <nav className="bottom-nav" aria-label="Main navigation">
        <NavLink to="/routine"><Icon name="calendar" size="22" />Routine</NavLink>
        <NavLink to="/goals"><Icon name="target" size="22" />Target</NavLink>
        <NavLink to="/" end className="home-btn" aria-label="Home">
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V20h14V9.5" /><path d="M10 20v-6h4v6" />
          </svg>
        </NavLink>
        <NavLink to="/money"><Icon name="wallet" size="22" />Money</NavLink>
        <NavLink to="/summary"><Icon name="chart" size="22" />Summary</NavLink>
      </nav>
    </div>
  )
}
