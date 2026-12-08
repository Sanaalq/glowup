// WIB dates. The app stores 'YYYY-MM-DD' calendar dates in the user's local time,
// and the user is in Asia/Jakarta, so every date the cron writes must be WIB too.
const FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
})

// Date | ISO string -> 'YYYY-MM-DD' in WIB, or null when the value is not a date.
export function jakartaDate(value) {
  if (value === null || value === undefined || value === '') return null
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return null
  const p = Object.fromEntries(FMT.formatToParts(d).map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}`
}