// Line icons: 24 grid, currentColor, 1.5 stroke, sized to text (1em default).
const P = {
  calendar: <><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></>,
  target: <><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></>,
  wallet: <><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><rect x="4" y="8" width="16" height="11" rx="2.5"/><path d="M16 13.5h1.5"/></>,
  chart: <><path d="M4 20h16"/><path d="M7 16v-5M12 16V6M17 16v-8"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/></>,
  pencil: <><path d="M15.5 5.5l3 3L8 19H5v-3z"/><path d="M13.5 7.5l3 3"/></>,
  trash: <><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/><path d="M10 11v5.5M14 11v5.5"/></>,
  camera: <><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.5-2h5.6l1.5 2h2.2A1.5 1.5 0 0 1 20 8.5V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z"/><circle cx="12" cy="13" r="3.5"/></>,
  piggy: <><path d="M5 11a6 5 0 0 1 11.5-2H19v3l-1.5 1v3H15v2h-2.5v-1.5h-3V18H7v-2.5A5 5 0 0 1 5 11z"/><path d="M10 8h3M3.5 10.5h1.5"/></>,
  bag: <><path d="M5 8h14l-1 12H6z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></>,
  flame: <path d="M12 21a6 6 0 0 0 6-6c0-3.5-2.5-5.5-3.5-8.5-1.5 2-2 3.5-2.5 5-1-1-1.5-2.5-1.5-4C7.5 9.5 6 12 6 15a6 6 0 0 0 6 6z"/>,
  dumbbell: <><path d="M3.5 12h17"/><rect x="5.5" y="8" width="3" height="8" rx="1"/><rect x="15.5" y="8" width="3" height="8" rx="1"/></>,
  book: <><path d="M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5z"/><path d="M12 6.5v13"/></>,
  moon: <path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"/>,
  sparkle: <><path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8z"/><path d="M18.5 16v4M16.5 18h4"/></>,
  leaf: <><path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14z"/><path d="M5 19l8-8"/></>,
  alert: <><path d="M12 4l9 15.5H3z"/><path d="M12 10v4.5M12 17.2v.3"/></>,
  download: <><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19.5h14"/></>,
  'arrow-left': <path d="M19 12H5M11 6l-6 6 6 6"/>,
  'arrow-right': <path d="M5 12h14M13 6l6 6-6 6"/>,
  'arrow-up': <path d="M12 19V5M6 11l6-6 6 6"/>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5"/>,
}
export const CAT_ICON = { gym: 'dumbbell', karir: 'book', habits: 'moon', skincare: 'sparkle', nutrition: 'leaf' }

export default function Icon({ name, size = '1em', label, className = '' }) {
  return (
    <svg className={'icon ' + className} width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      {P[name]}
    </svg>
  )
}
