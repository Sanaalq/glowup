import { parseKey, todayKey } from './store.js'

// period='week' (Mon-Sun) or 'month' (1st-last). Returns {from,to} as 'YYYY-MM-DD' local dates.
export function periodRange(period, now = new Date()) {
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate()
  if (period === 'month') {
    const from = `${y}-${String(m + 1).padStart(2, '0')}-01`
    const last = new Date(y, m + 1, 0).getDate()
    const to = `${y}-${String(m + 1).padStart(2, '0')}-${String(last).padStart(2, '0')}`
    return { from, to }
  }
  // week: Monday=1..Sunday=0 -> shift so Monday is the start
  const dow = now.getDay() // 0=Sun, 1=Mon, ...
  const daysFromMon = dow === 0 ? 6 : dow - 1 // Sun->6, Mon->0
  const mon = new Date(y, m, d - daysFromMon)
  const sun = new Date(y, m, d + (6 - daysFromMon))
  return { from: todayKey(mon), to: todayKey(sun) }
}

// Auto goals count check-ins (task id once per day) in the period. Manual goals read .done field.
export function goalProgress(goal, state, now = new Date()) {
  const { from, to } = periodRange(goal.period, now)
  if (goal.kind === 'manual') {
    const done = manualDone(goal, now)
    return { count: done ? goal.target : 0, target: goal.target, pct: done ? 100 : 0, met: done }
  }
  // Auto: count days in [from,to] where the task (or any task in the category) was checked
  const days = Object.keys(state.logs).filter(k => k >= from && k <= to)
  let count = 0
  days.forEach(k => {
    const checked = state.logs[k]
    const match = checked.some(id => {
      const task = state.tasks.find(t => t.id === id)
      if (!task) return false
      if (goal.taskId) return task.id === goal.taskId
      return task.cat === goal.cat
    })
    if (match) count++
  })
  const pct = Math.min(100, Math.round((count / goal.target) * 100))
  return { count, target: goal.target, pct, met: count >= goal.target }
}

// Manual goals: reset done when doneAt is outside the current period
export function manualDone(goal, now = new Date()) {
  if (!goal.done || !goal.doneAt) return false
  const { from, to } = periodRange(goal.period, now)
  return goal.doneAt >= from && goal.doneAt <= to
}

export function activeGoals(state, period) {
  return (state.goals || []).filter(g => g.period === period)
}
