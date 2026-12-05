# UI-SPEC — GlowUp Hallmark polish (app scope, depth: polish)

Source of truth: SPEC.md § [OWNER] Design rule. Verb: **redesign · polish**. Keep the owner's look: pale grey-green ground, lime/mint accents, pastel category cards, black pills, big radii, black round Home button. Fix only what a gate names. Do not restructure.

Done = `node C:/Users/USER/AppData/Local/hermes/profiles/sphinx/skills/creative/hallmark/scripts/sloplint.mjs src/styles.css --scope app` prints **0 FAIL**. Remaining WARNs need a written reason in the report. `npm test` (src/store.test.js) and `npm run build` still pass.
Baseline: 87 FAIL, 5 WARN (48 ×61, 7a ×21, 34 ×3, 20 ×1, 10a ×1; WARN 29, F3, F5, F6 ×2).

Files the Coder edits: `src/styles.css`, `src/App.jsx`, `src/pages/*.jsx`, `src/PhotoParts.jsx`, and the new file `src/Icon.jsx`. `index.html` stays as is.

---

## 0. First lines of src/styles.css (gate 20)

Line 1 must be the comment. Nothing goes before it.

```css
/* Hallmark · checked: 2026-12-04 · genre: playful (inferred) · shape: app screen
 * floor: 0 FAIL · fixed: 7a, 10a, 15, 20, 26a, 27, 30a, 34, 39a, 48 · structural: 5 printed (see UI-SPEC §5)
 * built: the project · redesign: polish · v2.0.0 */
```

The genre is inferred as playful: pastel cards, a lime highlight and pill controls. The check stamp has no critique line, per flow.md § The sweep.

---

## 1. Token block

Replace the current `:root { … }` (lines 1–16) with the block below, verbatim. Every colour in the rest of the file must then be `var(--…)` or `transparent`/`currentColor`. **No hex, rgb() or rgba() outside `:root`.** Literals in the `style={}` attributes of JSX are also forbidden (Ring in Home.jsx; see §4.9).

```css
:root {
  /* ground + surfaces (tinted toward the green anchor, never pure #fff) */
  --color-ground: #dfe5dc;        /* outside the 430px column */
  --color-bg: #eef2ec;            /* app column */
  --color-paper: #fbfdf9;         /* was every #fff surface */
  --color-paper-soft: rgba(251, 253, 249, 0.75);  /* was rgba(255,255,255,.7/.75) */
  --color-paper-strong: rgba(251, 253, 249, 0.95);
  --color-track: #e7ebe5;         /* was #eef0ee / #eee: bar tracks, missed tag, grey chip */
  --color-thumb: #d9ded6;         /* was #ddd thumb placeholder */
  --color-rule: #d3dacf;          /* was #ddd chip/ghost outline */
  --color-field-border: #8a948a;  /* was #dde3da; field edge needs 3:1 on paper */

  /* ink */
  --color-ink: #121611;           /* was #111 */
  --color-ink-2: #3f463e;         /* was #444 */
  --color-muted: #5f675e;         /* was #6b7280; ≥4.5:1 on --color-bg and the pastels */
  --color-on-ink: #f6faef;        /* text on black pills/nav/send (was #fff) */

  /* accents (owner's) */
  --color-lime: #c8f169;
  --color-lime-soft: #e4f9b8;
  --color-mint: #a8e6cf;
  --color-focus: #4f8a17;         /* ring; ≥3:1 on bg, paper, pastels and ink */

  /* category pastels */
  --color-yellow: #fff4c2;
  --color-lavender: #e3e0ff;
  --color-teal: #d6f5ec;
  --color-peach: #ffe3d3;
  --color-grad-a: #d9f7c5;
  --color-grad-b: #ffd9e8;
  --color-danger-soft: #ffe4e4;

  /* status */
  --color-ok: #2d8659;
  --color-warn: #b45309;
  --color-warn-fill: #f59e0b;
  --color-over: #b91c1c;
  --color-over-fill: #dc2626;     /* danger pill + over bar */

  /* overlays + shadows */
  --color-scrim: rgba(18, 22, 17, 0.4);
  --color-ink-8: rgba(18, 22, 17, 0.08);   /* bar default track */
  --color-ink-12: rgba(18, 22, 17, 0.12);  /* ring track (Home Ring) */
  --shadow: 0 6px 24px rgba(18, 22, 17, 0.06);
  --shadow-float: 0 8px 30px rgba(18, 22, 17, 0.12);   /* input-bar */
  --shadow-nav: 0 -6px 24px rgba(18, 22, 17, 0.06);
  --shadow-home: 0 8px 20px rgba(18, 22, 17, 0.25);

  /* onboarding blob */
  --color-blob-1: #5fbf3a;
  --color-blob-2: #8fd65a;
  --color-blob-3: #3e9a2c;
  --shadow-blob: 0 30px 60px rgba(90, 170, 50, 0.35), inset -18px -24px 40px rgba(30, 90, 20, 0.35);

  /* shape */
  --radius: 24px;
  --radius-lg: 28px;
  --radius-md: 20px;
  --radius-sm: 16px;
  --radius-xs: 12px;
  --radius-pill: 999px;

  /* motion */
  --dur-micro: 120ms;
  --dur-short: 220ms;
  --dur-long: 420ms;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in: cubic-bezier(0.7, 0, 0.84, 0);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);

  /* type */
  --font-body: Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;

  font-family: var(--font-body);
  color: var(--color-ink);
  background: var(--color-ground);
  caret-color: var(--color-ink);
  accent-color: var(--color-ink);
}
::selection { background: var(--color-lime); color: var(--color-ink); }
```

That is **53 custom properties**. Remove the old names `--bg --lime --mint --yellow --lavender --teal --peach --ink --muted`, and rename every `var(--x)` use: `--bg`→`--color-bg`, `--lime`→`--color-lime`, `--mint`→`--color-mint`, `--yellow`→`--color-yellow`, `--lavender`→`--color-lavender`, `--teal`→`--color-teal`, `--peach`→`--color-peach`, `--ink`→`--color-ink`, `--muted`→`--color-muted`. `--radius` and `--shadow` keep their names.

### Old literal → token (every sloplint 48 / 7a hit)

| Line (current) | Selector · property | Old | New |
|---|---|---|---|
| 15 | :root background | #dfe5dc | --color-ground |
| 25 | :focus-visible outline | #7bbf2a | --color-focus (see §4.1) |
| 31 | .error color | #b91c1c | --color-over |
| 37 | .pill color | #fff | --color-on-ink |
| 40 | .pill.ghost bg / shadow | #fff / #ddd | --color-paper / --color-rule |
| 41 | .pill.danger bg | #dc2626 | --color-over-fill (text --color-on-ink) |
| 42 | .icon-btn bg | #fff | --color-paper (and see §3 F5) |
| 43 | .icon-btn.small bg | rgba(255,255,255,.7) | transparent (§3 F5) |
| 47 | .field input border / bg | #dde3da / #fff | --color-field-border / --color-paper |
| 50 | .chip bg / shadow | #fff / #ddd | --color-paper / --color-rule |
| 51 | .chip.on color | #fff | --color-on-ink |
| 53 | .chip:focus-within outline | #7bbf2a | --color-focus |
| 62–65 | .blob gradients | rgba(255,255,255,.95), #5fbf3a, #8fd65a, #3e9a2c | --color-paper-strong, --color-blob-1, --color-blob-2, --color-blob-3 |
| 66 | .blob box-shadow | two rgba | --shadow-blob |
| 74 | .tag bg | #fff | --color-paper |
| 84 | .today-photos bg | #fff | --color-paper |
| 86 | .highlight gradient | #e4f9b8 | --color-lime-soft |
| 94 | .card-emoji bg | rgba(255,255,255,.75) | removed: the class becomes .card-icon (§3) |
| 96 | .card-count color | #444 | --color-ink-2 |
| 97 | .bar bg | rgba(17,17,17,.08) | --color-ink-8 |
| 102 | .gradient | #d9f7c5, #ffd9e8 | --color-grad-a, --color-grad-b |
| 104 | .danger-soft | #ffe4e4 | --color-danger-soft |
| 108 | a.card-flat bg | #fff | --color-paper |
| 142, 151 | .bar.track, .list-row .bar | #eef0ee | --color-track |
| 146 | .list-row bg | #fff | --color-paper |
| 160 | .chip.tag-chip.grey | #eee | --color-track |
| 178 | .sel border / bg | #dde3da / #fff | --color-field-border / --color-paper |
| 181 | .bar.warn span | #f59e0b | --color-warn-fill |
| 182 | .bar.over span | #dc2626 | --color-over-fill |
| 187 | .card-flat.plain | #fff | --color-paper |
| 188–190 | .ok/.warn/.over-text | #2d8659 / #b45309 / #b91c1c | --color-ok / --color-warn / --color-over |
| 200 | .check bg / border | #fff / #111 | --color-paper / --color-ink |
| 208 | .input-bar bg / shadow | #fff / rgba(0,0,0,.12) | --color-paper / --shadow-float |
| 210 | .send color | #fff | --color-on-ink |
| 213 | .bottom-nav bg / shadow | #fff / rgba(0,0,0,.06) | --color-paper / --shadow-nav |
| 218 | .home-btn color / shadow | #fff / rgba(0,0,0,.25) | --color-on-ink / --shadow-home |
| 219 | .home-btn.active shadow | rgba(0,0,0,.25) | --shadow-home |
| 222 | .backdrop | rgba(0,0,0,.4) | --color-scrim |
| 223 | .viewer bg | #fff | --color-paper |
| 231 | .day-card | #fff | --color-paper |
| 236 | .tag-missed | #eef0ee | --color-track |
| 243 | .file-btn:focus-within | #7bbf2a | --color-focus |
| 246 | .thumb-img bg | #ddd | --color-thumb |
| 249 | .compare bg | #fff | --color-paper |
| 264 | .text-danger | #b91c1c | --color-over |
| 265 | .add-routine | #fff | --color-paper |
| JSX Home.jsx:170–171 | Ring strokes | rgba(17,17,17,.12) / #111 | `stroke="var(--color-ink-12)"` / `stroke="var(--color-ink)"` |

Radii: replace literal `28px`→`var(--radius-lg)`, `20px`→`var(--radius-md)`, `16px`/`18px`→`var(--radius-sm)`, `12px`→`var(--radius-xs)`, `999px`→`var(--radius-pill)`. Leave the blob's organic `%` radii alone.

---

## 2. New file src/Icon.jsx (gate 30a: no emoji as icons)

```jsx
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
```

The category icon is looked up by `c.id` through `CAT_ICON`. `store.js` stays unchanged and its `emoji` field is simply no longer rendered.

### Emoji / glyph occurrences → icon (37 emoji + 9 icon-button glyphs)

| File:line | Now | Replace with |
|---|---|---|
| App.jsx:37 | 🗓️ | `<Icon name="calendar" size="22" />` |
| App.jsx:38 | 🎯 | `<Icon name="target" size="22" />` |
| App.jsx:44 | 💰 | `<Icon name="wallet" size="22" />` |
| App.jsx:45 | 📊 | `<Icon name="chart" size="22" />` |
| App.jsx:40–42 | inline home svg | keep it as is (already an SVG) |
| Home.jsx:20 | ⚙️ | `<Icon name="settings" size="22" />` |
| Home.jsx:27 | 🔥 | `<Icon name="flame" className="inline" />` before the text `${streak}-day streak` (wording unchanged) |
| Home.jsx:38 | {c.emoji} ×5 categories | `<span className="card-icon" aria-hidden><Icon name={CAT_ICON[c.id]} size="28" /></span>` |
| Home.jsx:126 | ⚠️ | `<Icon name="alert" className="inline" />` |
| Home.jsx:130 | 💰 | `<span className="card-icon sm" aria-hidden><Icon name="piggy" size="22" /></span>` |
| Home.jsx:137 | 🛍️ | same as above with `name="bag"` |
| Category.jsx:28 | ← | `<Icon name="arrow-left" size="22" />` |
| Category.jsx:29 | {cat.emoji} in h1 | `<Icon name={CAT_ICON[cat.id]} className="inline" />` |
| Category.jsx:42 | ✓ in .check | `<Icon name="check" size="18" />` |
| Category.jsx:52 | 🗑 | `<Icon name="trash" size="18" />` |
| Category.jsx:61 | ↑ | `<Icon name="arrow-up" size="22" />` |
| Routine.jsx:15, 70 | {c.emoji} ×2 sites | `<Icon name={CAT_ICON[c.id]} className="inline" />` |
| Routine.jsx:97 / 98 | ✏️ / 🗑 | pencil / trash, size 18 |
| Summary.jsx:45 | {cat.emoji} | `<Icon name={CAT_ICON[cat.id]} className="inline" />` |
| Goals.jsx:152 / 153 | ✏️ / 🗑 | pencil / trash, size 18 |
| Money.jsx:94, 153 | ✏️ | pencil, size 18 |
| Money.jsx:95, 154, 274 | 🗑 | trash, size 18 |
| Money.jsx:332 / 333 | ← / → | arrow-left / arrow-right, size 18 |
| Savings.jsx:54 | ← | arrow-left, size 22 |
| Savings.jsx:69 / 70, 104 | ✏️ / 🗑 | pencil / trash, size 18 |
| Wishlist.jsx:68 | ← | arrow-left, size 22 |
| Wishlist.jsx:95 / 96 | ✏️ / 🗑 | pencil / trash, size 18 |
| Settings.jsx:25 | ← | arrow-left, size 22 |
| Settings.jsx:32 | ⬇ | `<Icon name="download" />` before "Export JSON" |
| Photos.jsx:30 | ← | arrow-left, size 22 |
| PhotoParts.jsx:47 | 📷 | `<Icon name="camera" />` before the label text |
| Onboarding.jsx:11–14 | 💪 📚 ✨ 🥗 | `<Icon name="dumbbell|book|sparkle|leaf" />` + the existing label word |
| Onboarding.jsx:19 | → in .arrow | `<Icon name="arrow-right" size="22" />` |

**Keep as typography (copy, not icons):** "See all →", "add one →", "+N more →", "Edit schedule in Routine →", "View link →", "✓ Done", "✓ Bought", "✓ Goal complete!", "✓ Done · Undo", Summary ✓/○ list marks, Money ↑/↓/→ vs-last-month text, "•" separators. Wording does not change.

CSS to add:

```css
.icon { flex: none; display: block; }
.icon.inline { display: inline-block; vertical-align: -0.15em; margin-right: 0.3em; }
.bottom-nav a .icon { opacity: 0.7; }
.bottom-nav a.active .icon { opacity: 1; }
.card-icon { display: grid; place-items: center; width: 28px; height: 28px; color: var(--color-ink); }
.card .card-icon.sm { width: 22px; height: 22px; }
```

Delete `.bottom-nav a span { filter: grayscale… }`, the `.active span` rule, `.card-emoji` and `.card-emoji.sm`. Rename the selectors in the `:last-child:nth-child(odd) .card-emoji` rule to `.card-icon`.

---

## 3. WARN F5: no tinted coin behind icons

- `.icon-btn` (42px) becomes a transparent text-size icon button with a 44px hit target: `width: 44px; height: 44px; border-radius: var(--radius-pill); border: 0; background: transparent; color: var(--color-ink); display: grid; place-items: center; box-shadow: none;`. Hover: `background: var(--color-ink-8)`, inside `@media (hover: hover)`. The hover tint is not a resting coin.
- `.icon-btn.small` becomes `width: 36px; height: 36px; position: relative;` plus `.icon-btn.small::before { content: ""; position: absolute; inset: -4px; }`, which gives a 44px hit target.
- The category card icon (`.card-icon`) has no background.
- The `.check` circle and the `.send` button are controls and stay as they are. They are not icon tiles; their selectors contain no "icon".
- Onboarding `.pill .arrow` keeps its lime circle. It is the pill's own affordance, and the selector has no "icon". Accepted.

---

## 4. Other gate fixes

### 4.1 Focus (gates 15, 26a). Instant, 3:1 contrast
```css
:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; transition: none; }
.field input:focus-visible, .sel:focus-visible, .input-bar input:focus-visible { outline-offset: -3px; }
.chip:has(input:focus-visible), .upload .file-btn:has(input:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 2px; }
.bottom-nav a.home-btn:focus-visible { outline-color: var(--color-lime); outline-offset: 3px; }
```
- Replace `.chip:focus-within` and `.file-btn:focus-within` with the `:has(...:focus-visible)` rules above.
- The `.input-bar input` rule `outline: 0` is replaced by `.input-bar:has(input:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 2px; }`, and the inner input gets `outline: none`.

### 4.2 Fields (gate 39a)
- `.field input` and `.sel`: `border: 1px solid var(--color-field-border); outline: 2px solid transparent; outline-offset: -3px; min-height: 44px; font-size: 1rem;`. The 16px font size stops iOS from zooming. The border width never changes between states.
- Hover: `background: var(--color-bg)`.
- Add `.field input[aria-invalid="true"] { border-color: var(--color-over); }`. This is CSS only; no logic is added.

### 4.3 Motion (gates 10a, 27, 12)
- `.bar span`: drop `transition: width 0.3s`. Keep `width` as the static inline style and add no transition.
- `.card`: `transition: transform var(--dur-micro) var(--ease-out);`
- Pills, chips, icon-btn, send, nav links: `transition: background-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out), transform var(--dur-micro) var(--ease-out);`. Never use `all`.
- Animations: `.blob` keeps `morph` (transform plus border-radius on a decorative element; the coordinator accepts it). `.tag` keeps `float`.
- Replace the reduced-motion line with a global fallback at the end of the file:
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
  .card:active, .pill:active { transform: none; }
}
```

### 4.4 Overflow (gate 34)
```css
html, body { overflow-x: clip; }
```
- `.bottom-nav` and `.viewer`: change `width: min(430px, 100vw)` to `width: 100%; max-width: 430px;`.
- `.input-bar`: change `width: calc(min(430px,100vw) - 2rem)` to `width: calc(100% - 2rem); max-width: calc(430px - 2rem);`.
- `.viewer`: `max-height: 100dvh`. `.app` and `.onboarding`: `min-height: 100dvh`.

### 4.5 Headings (F3)
`h1, h2, h3 { text-wrap: balance; }` and `p, li { text-wrap: pretty; }`.

### 4.6 Figures (F6). Tabular numerals on every number
```css
.big-num, .amt, .stat-cell p, .split, .card-count, .row-top span:last-child, .acc-row b,
.report b, .day-head span, .budget-row .nowrap, .list-top .amt, .gallery + .small, .thumb .small { font-variant-numeric: tabular-nums; }
```
`.big-num` also gets `font-variant-numeric: tabular-nums` directly, which settles both F6 hits.

### 4.7 Onboarding orb (WARN 29)
Delete `.hero::before` entirely (the blurred mint orb). The blob keeps its solid gradient and its offset shadow. Decision: delete it, do not waive it.

### 4.8 Control states (interaction-and-states.md)
Wrap every hover rule in `@media (hover: hover)`.

| Control | Hover | Active | Disabled |
|---|---|---|---|
| `.pill` (ink) | `background: var(--color-ink-2)` | `transform: translateY(1px)` | shared rule below |
| `.pill.ghost` | `background: var(--color-bg)` | translateY(1px) | ″ |
| `.pill.danger` | `filter: none; background: var(--color-over)` | translateY(1px) | ″ |
| `.chip` (not .on, not .tag-chip) | `box-shadow: inset 0 0 0 1.5px var(--color-ink-2)` | translateY(1px) | ″ |
| `.icon-btn` | `background: var(--color-ink-8)` | translateY(1px) | ″ |
| `.send` | `background: var(--color-ink-2)` | translateY(1px) | ″ |
| `.card`, `a.card-flat` | `box-shadow: var(--shadow-float)` | existing scale(0.97) | n/a |
| `.bottom-nav a` | `color: var(--color-ink)` | none | n/a |
| `.text-danger`, `.link`, `.sect-head a` | `text-decoration: underline; text-underline-offset: 0.2em` | none | n/a |
| `.task-main` (button) | `background: var(--color-ink-8); border-radius: var(--radius-sm)` | none | n/a |

Shared disabled rule: `button:disabled, .pill:disabled { opacity: 0.55; cursor: not-allowed; transform: none; }`. Controls already set the native `disabled` attribute.
Hit targets: `.chip` gets `min-height: 36px`, `.chip.day` gets `min-height: 36px`, and `.pill.sm` gets `min-height: 36px`. Each keeps the 44px hit area from its padding and gap. Nothing smaller than 32px.

### 4.9 Ring (Home.jsx:166–175)
Replace the stroke literals per the §1 table. Markup and maths stay the same.

### 4.10 Data-region states (flow.md App screens)
Draw only the states the app already has logic for. List the rest; do not build them.

| Region | Empty (exists) | Error (exists) | Loading |
|---|---|---|---|
| Home category cards | "No tasks today" | none | none (sync store) |
| Home Targets | "No weekly target yet…" | none | none |
| Home Money / Savings / Wishlist | "No goals yet", "Nothing yet" | none | none |
| Today's photos / Photos / Summary photos | "No photos yet…" | `.error` role=alert | **missing**: IndexedDB load is async. List it for the owner; do not build |
| Category tasks, Routine, Goals, Money txns, Budgets, Savings, Wishlist | existing `.empty` lines | form `alert()` | none |

Styling only: `.empty` becomes `color: var(--color-muted); padding: 1rem; text-align: center; border: 1px dashed var(--color-rule); border-radius: var(--radius-sm);`. `.error` becomes `color: var(--color-over); font-weight: 600;`, and the existing role=alert stays.

---

## 5. Structural findings (print only, do not build)

1. Modals are bottom sheets with no focus trap, no Esc to close and no `aria-modal` (Money, Goals, Savings, Wishlist, PhotoParts PhotoViewer). Fix: a shared `<Sheet>` with a focus trap.
2. Native `alert()`, `confirm()` and `prompt()` are used for validation, deletes and account edit (Money.jsx:28, 49–67; all pages). Fix: inline field errors plus an undo for deletes.
3. Filters live in component state, not the URL (Money account filter, Wishlist active/bought/dropped, Money report month). Fix: query params.
4. The photo regions have no loading state while IndexedDB reads (PhotoParts.jsx:8–25). Fix: a 3-thumb skeleton.
5. There are two filled-primary pill recipes per screen (F4 risk). Examples: Money has "+ Add transaction" and the modal Save; Wishlist has "Mark bought" next to the ghosts; Savings has a "+ Add / withdraw money" per goal plus "+ Add goal". Fix: one primary per screen, the others ghost.

---

## 6. Do not change

- Routes in App.jsx and the 5-slot nav order: **Routine, Target, Home (centre), Money, Summary**. Labels and `aria-label`s stay. Home keeps its Targets and Money summary cards.
- `src/store.js` (including the `emoji` field in CATEGORIES), `src/money.js`, `src/goals.js`, `src/photos.js`, `src/store.test.js`, `src/main.jsx`, `index.html`.
- All copy wording, placeholders, aria labels, confirm and alert texts, and the `fmtRp` Rupiah format.
- Handlers, `key`s, `id`s, `name`s, `htmlFor`, and the input `type`/`capture`/`accept` attributes.
- The owner's palette values (the hex values in §1 are the same colours, lifted into tokens; only #fff, #111, #6b7280 and the focus green are nudged for the gates).
- Layout, grid, spacing and the order of sections on every screen.
