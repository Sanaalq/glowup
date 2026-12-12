import { useSyncExternalStore } from 'react'
import { configured, pullState, pushState, onAuthChange, getAccessToken } from './cloud.js'
import { collapseAccounts } from './money.js'

const KEY = 'glowup:v1'
const SYNC_KEY = 'glowup:syncedAt' // timestamp of the last state we pushed or adopted

// Ids are stored in user data: rename labels freely, never the ids.
export const CATEGORIES = [
  { id: 'gym', name: 'Exercise', emoji: '💪', color: 'yellow' },
  { id: 'karir', name: 'Learn', emoji: '📚', color: 'lavender' },
  { id: 'habits', name: 'Habits', emoji: '🌙', color: 'mint' },
  { id: 'skincare', name: 'Skincare', emoji: '✨', color: 'gradient' },
  { id: 'nutrition', name: 'Nutrition', emoji: '🥗', color: 'peach' },
]

const SEED = {
  gym: ['45 min workout', 'Drink 2L water'],
  karir: ['Study AWS 30 min', 'Read 10 pages'],
  habits: ['Sleep before 11 pm', 'Walk 6,000 steps'],
  skincare: ['Morning skincare', 'Night skincare'],
  nutrition: ['Eat vegetables', 'Protein with every meal'],
}

const VERSION = 4
// Old Indonesian seed titles -> English (exact match only; user-written titles stay as they are).
const OLD_SEEDS = {
  'Latihan 45 menit': '45 min workout', 'Minum air 2L': 'Drink 2L water',
  'Belajar AWS 30 menit': 'Study AWS 30 min', 'Baca 10 halaman': 'Read 10 pages',
  'Tidur sebelum jam 11': 'Sleep before 11 pm', 'Jalan 6000 langkah': 'Walk 6,000 steps',
  'Skincare pagi': 'Morning skincare', 'Skincare malam': 'Night skincare', 'Makan sayur': 'Eat vegetables',
}

// v1 -> v2: name gate becomes `onboarded`, seed titles translated, 'Makan sayur' moves to nutrition. Ids kept so logs stay valid.
// v2 -> v3: add money defaults
// v3 -> v4: add goals, money.budgets
export function migrate(s) {
  if (s.v >= VERSION) return s
  const { name, ...rest } = s
  const tasks = (s.tasks || []).map((t) => OLD_SEEDS[t.title]
    ? { ...t, title: OLD_SEEDS[t.title], ...(t.title === 'Makan sayur' && { cat: 'nutrition' }) }
    : t)
  const money = s.money || {
    accounts: [
      { id: uid(), name: 'Cash', start: 0 },
      { id: uid(), name: 'BCA', start: 0 },
      { id: uid(), name: 'BSI', start: 0 },
      { id: uid(), name: 'ShopeePay', start: 0 },
    ],
    txns: [],
    goals: [],
    deposits: [],
    wishlist: [],
  }
  if (!money.budgets) money.budgets = []
  return { ...rest, v: VERSION, onboarded: !!(s.onboarded || name), tasks, logs: s.logs || {}, money, goals: s.goals || [] }
}

const uid = () => Math.random().toString(36).slice(2, 10)

export function initialState() {
  const tasks = Object.entries(SEED).flatMap(([cat, titles]) => titles.map((title) => ({ id: uid(), cat, title })))
  return {
    v: VERSION,
    onboarded: false,
    tasks,
    logs: {},
    goals: [],
    money: {
      accounts: [
        { id: uid(), name: 'Cash', start: 0 },
        { id: uid(), name: 'BCA', start: 0 },
        { id: uid(), name: 'BSI', start: 0 },
        { id: uid(), name: 'ShopeePay', start: 0 },
      ],
      txns: [],
      goals: [],
      deposits: [],
      wishlist: [],
      budgets: [],
    },
  }
}

// Local-date key (not UTC) so "today" matches the user's clock.
export function todayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function shiftDays(d, n) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6] // 0=Sunday .. 6=Saturday, same as Date#getDay

// Parse 'YYYY-MM-DD' as a LOCAL date (new Date(string) would be UTC).
export const parseKey = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d) }

// Tasks saved before schedules existed have no `days` -> every day.
export const scheduledOn = (task, date) => !task.days || task.days.includes(date.getDay())

// shortcut: past days are scored against the CURRENT task list, so deleting/adding tasks rewrites history; store per-day snapshots if that matters.
export function dayStats(state, key, cat) {
  const date = parseKey(key)
  const tasks = state.tasks.filter((t) => (!cat || t.cat === cat) && scheduledOn(t, date))
  const done = new Set(state.logs[key] || [])
  const doneCount = tasks.filter((t) => done.has(t.id)).length
  return { done: doneCount, total: tasks.length, pct: tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0 }
}

// Per-category checked/missed tasks for one day; categories with nothing scheduled are left out.
export function daySummary(state, key) {
  const date = parseKey(key)
  const done = new Set(state.logs[key] || [])
  const tasks = state.tasks.filter((t) => scheduledOn(t, date))
  const byCat = CATEGORIES.map((c) => {
    const mine = tasks.filter((t) => t.cat === c.id)
    return { cat: c, done: mine.filter((t) => done.has(t.id)), missed: mine.filter((t) => !done.has(t.id)) }
  }).filter((g) => g.done.length || g.missed.length)
  const n = byCat.reduce((a, g) => a + g.done.length, 0)
  return { done: n, total: tasks.length, pct: tasks.length ? Math.round((n / tasks.length) * 100) : 0, byCat }
}

// 'Mon, 30 Nov' (en-GB has no comma after the weekday, so join it ourselves).
export const fmtDay = (d) =>
  `${d.toLocaleDateString('en-GB', { weekday: 'short' })}, ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`

const met = (state, key) => {
  const s = dayStats(state, key)
  return s.total > 0 && s.done / s.total >= 0.8
}

// Consecutive days >=80% ending today (if today met) or yesterday (today still in progress).
export function currentStreak(state, now = new Date()) {
  let d = met(state, todayKey(now)) ? now : shiftDays(now, -1)
  let n = 0
  while (met(state, todayKey(d))) { n++; d = shiftDays(d, -1) }
  return n
}

export function bestStreak(state) {
  const keys = Object.keys(state.logs).filter((k) => met(state, k)).sort()
  let best = 0, run = 0, prev = null
  for (const k of keys) {
    const d = parseKey(k)
    run = prev && todayKey(shiftDays(prev, 1)) === k ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

export function lastDays(n, now = new Date()) {
  return Array.from({ length: n }, (_, i) => shiftDays(now, i - n + 1))
}

// ---- persistence + React binding ----
function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = migrate(JSON.parse(raw))
      return s.money ? { ...s, money: collapseAccounts(s.money) } : s
    }
  } catch { /* corrupt or unavailable storage: start fresh */ }
  return initialState()
}

let state = typeof localStorage === 'undefined' ? initialState() : load()
const listeners = new Set()

// ---- optional cloud sync (inert unless configured) ----
export const getSyncedAt = () => {
  try { return localStorage.getItem(SYNC_KEY) } catch { return null }
}

let pushTimer
let adopting = false // true while remote state is being adopted: do not echo it back
function schedulePush() {
  if (!configured || adopting) return
  clearTimeout(pushTimer)
  // Coalesce rapid toggles: only the latest state goes up.
  pushTimer = setTimeout(async () => {
    try {
      const at = await pushState(state, getSyncedAt())
      if (at?.conflict) { await rebase(); return }
      if (!at) return
      localStorage.setItem(SYNC_KEY, at)
      listeners.forEach((l) => l()) // moves the "last synced" line in Settings
    } catch { /* offline or rejected: local state stays the truth, the next change retries */ }
  }, 1200)
}

// The row changed under us (nightly mail cron, another phone). Adopt their copy, put this
// device's money rows back on top so nothing typed here is lost, then push once more.
// shortcut: the union resurrects a transaction deleted locally in that same window.
async function rebase() {
  const remote = await pullState()
  if (!remote) return
  const theirs = migrate(remote.data)
  const mine = state.money || {}
  const theirsMoney = theirs.money || {}
  const ids = new Set((theirsMoney.txns || []).map((t) => t.id))
  const accounts = [...(theirsMoney.accounts || [])]
  for (const a of mine.accounts || []) if (!accounts.some((x) => x.id === a.id)) accounts.push(a)
  const merged = {
    ...theirs,
    money: collapseAccounts({
      ...theirsMoney,
      accounts,
      txns: [...(theirsMoney.txns || []), ...(mine.txns || []).filter((t) => !ids.has(t.id))],
    }),
  }
  clearTimeout(pushTimer)
  adopting = true
  try { set(merged) } finally { adopting = false }
  const at = await pushState(merged, remote.updatedAt)
  if (at && !at.conflict) {
    localStorage.setItem(SYNC_KEY, at)
    listeners.forEach((l) => l())
  } else if (at?.conflict) {
    localStorage.setItem(SYNC_KEY, remote.updatedAt) // marker moved on: the next edit retries
  }
}

// Adopt the server copy unconditionally — used by "Sync from email", where the server has
// just merged new transactions and waiting for the next page load is the whole complaint.
// shortcut: an edit still inside the 1200ms push debounce is dropped, so sync after typing
// waits a beat.
async function adoptRemote() {
  const remote = await pullState()
  if (!remote) return
  clearTimeout(pushTimer)
  adopting = true
  try { set(migrate(remote.data)) } finally { adopting = false }
  localStorage.setItem(SYNC_KEY, remote.updatedAt)
}

// "Sync from email": ask the function to pull bank mail into the row, then adopt it.
// Returns how many transactions the server added.
export async function syncTransactions() {
  const token = await getAccessToken()
  if (!token) throw new Error('Sign in first')
  const res = await fetch('/api/finance/sync', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
  const out = await res.json().catch(() => ({}))
  if (!res.ok || !out.ok) throw new Error(out.error || `mail sync failed (${res.status})`)
  if (out.written) await adoptRemote()
  return out.added?.length || 0
}

// Adopt the cloud copy when it is newer than this device's last sync, and on a first
// sign-in only into a device with no check-in history yet. Local data always wins otherwise.
if (configured) {
  onAuthChange(async (user) => {
    if (!user) return
    try {
      const remote = await pullState()
      const at = getSyncedAt()
      const noHistory = Object.keys(state.logs || {}).length === 0
      if (remote && (at ? remote.updatedAt > at : noHistory)) {
        clearTimeout(pushTimer) // a queued push of the pre-adopt state would overwrite what we just adopted
        adopting = true
        try { set(migrate(remote.data)) } finally { adopting = false }
        localStorage.setItem(SYNC_KEY, remote.updatedAt)
      } else if (!remote || !at || remote.updatedAt < at) schedulePush() // this device is ahead: send it up
    } catch { /* offline: keep the local copy */ }
  })
}

function set(next) {
  state = next
  // No localStorage in the test/SSR env: keep state in memory instead of blowing up.
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch (e) { alert('Could not save data: ' + e.message) }
  }
  listeners.forEach((l) => l())
  schedulePush()
}

export const getState = () => state
export function useStore() {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), getState)
}

export const finishOnboarding = () => set({ ...state, onboarded: true })

export function addTask(cat, title, days = ALL_DAYS) {
  title = title.trim()
  if (!title || !CATEGORIES.some((c) => c.id === cat)) return
  set({ ...state, tasks: [...state.tasks, { id: uid(), cat, title, days: days.length ? [...days].sort() : ALL_DAYS }] })
}

// Invalid fields (empty title, unknown cat, empty days) are ignored, the rest still applies.
export function updateTask(id, { title, cat, days } = {}) {
  const t = state.tasks.find((x) => x.id === id)
  if (!t) return
  const next = { ...t }
  if (title?.trim()) next.title = title.trim()
  if (CATEGORIES.some((c) => c.id === cat)) next.cat = cat
  if (days?.length) next.days = [...days].sort()
  set({ ...state, tasks: state.tasks.map((x) => (x.id === id ? next : x)) })
}

export function removeTask(id) {
  const logs = Object.fromEntries(Object.entries(state.logs).map(([k, ids]) => [k, ids.filter((x) => x !== id)]))
  set({ ...state, tasks: state.tasks.filter((t) => t.id !== id), logs })
}

// Drop one weekday; dropping the last one deletes the task (and its logs).
export function removeTaskDay(id, day) {
  const t = state.tasks.find((x) => x.id === id)
  if (!t) return
  const days = (t.days || ALL_DAYS).filter((d) => d !== day)
  if (days.length) updateTask(id, { days })
  else removeTask(id)
}

export function toggleTask(id, key = todayKey()) {
  const ids = state.logs[key] || []
  const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
  set({ ...state, logs: { ...state.logs, [key]: next } })
}

export function resetAll() {
  set(initialState())
}

export const update = (fn) => set(fn(state))
