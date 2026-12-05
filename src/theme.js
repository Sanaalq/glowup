// Theme preference: 'system' | 'light' | 'dark'. Lives in its own key so
// Export/Reset of app data never touches it. Writes data-theme on <html>;
// styles.css only knows two token sets, so this is the single place
// where "follow the OS" is resolved.
const KEY = 'glowup:theme'
const mq = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(prefers-color-scheme: dark)')
  : null

export const getTheme = () => {
  try { return localStorage.getItem(KEY) || 'system' } catch { return 'system' }
}

function apply() {
  const pref = getTheme()
  const dark = pref === 'dark' || (pref === 'system' && !!mq?.matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

export function setTheme(pref) {
  try { localStorage.setItem(KEY, pref) } catch { /* private mode: stay in-memory */ }
  apply()
  window.dispatchEvent(new Event('glowup:theme'))
}

if (mq) mq.addEventListener('change', apply)
apply()