import { ALL_DAYS } from './store.js'

export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const MON_FIRST = [1, 2, 3, 4, 5, 6, 0]

// value: weekday numbers (0=Sun). Never lets the last day be switched off.
export default function DayPicker({ value = ALL_DAYS, onChange, label = 'Schedule' }) {
  const toggle = (d) => {
    const next = value.includes(d) ? value.filter((x) => x !== d) : [...value, d]
    if (next.length) onChange(next.sort())
  }
  // Monday-first rows; values stay Date#getDay numbers.
  return (
    <div className="days" role="group" aria-label={label}>
      {MON_FIRST.map((d) => (
        <button key={d} type="button" className={'chip day' + (value.includes(d) ? ' on' : '')}
          aria-pressed={value.includes(d)} aria-label={DAY_LONG[d]} onClick={() => toggle(d)}>{DAY_SHORT[d]}</button>
      ))}
      <button type="button" className={'chip day' + (value.length === 7 ? ' on' : '')}
        aria-pressed={value.length === 7} onClick={() => onChange(ALL_DAYS)}>Every day</button>
    </div>
  )
}
