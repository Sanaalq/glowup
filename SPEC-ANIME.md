# SPEC-ANIME — Ghibli paper pass (owner request, 2026-12-05)

Owner: *"gw pgn layout anime anime an gini coba dlu as your reference di aplikasi ke daily tracking ku ya page nya sesuai sama yang berhubungan ya anime nya"*
Direction picked by owner from the clarify form: **Ghibli / lembut — kartu pastel, garis tangan, tekstur kertas.**

`coba dlu` = a trial, not a rewrite. One pass, revertable, no behaviour change.

---

## VERIFIED FACTS (measured by coordinator, trust these, do not re-derive)

| Fact | Value | How measured |
|---|---|---|
| Baseline sloplint | `0 FAIL, 0 REFLEX, 0 WARN` | `node .../hallmark/scripts/sloplint.mjs src/styles.css --scope app` |
| Baseline build | ✓ | `npm run build` |
| Baseline tests | 56/56 | `npx vitest run` |
| `src/styles.css` | 1409 lines, 25 840 chars | `wc` |
| Tokens | 55 in `:root`, mirrored in `:root[data-theme="dark"]` | grep |
| Colour literals in CSS | 0 (all `var(--color-*)`) | grep |
| Font families declared | 1 (`system-ui` stack) | grep `font-family` |
| Emoji in JSX | 0 | grep |
| Icon names available | `calendar, target, wallet, chart, settings, pencil, trash, camera, piggy, bag, dumbbell, book, sparkle, leaf, alert, download` + `CAT_ICON` map | `src/Icon.jsx` |
| sloplint rule: fonts | **≥2 font families required** (`GUARDS['1']`) | sloplint source |
| sloplint rule: italic display | needs `font-synthesis: none` declared (`38ii`) | sloplint source |
| sloplint rule: focus | no `transition` on outline/box-shadow for `:focus` (`15`) | sloplint source |
| Gradients | `.highlight`/gradient text is already single-hue by design — do **not** reintroduce a gradient | SPEC.md ruling |
| Serif faces on this host | Georgia ✓, Palatino Linotype ✓, Cambria ✓, Book Antiqua ✓, Constantia ✓ | `C:/Windows/Fonts` |

Contrast targets already computed and MUST hold after the pass (WCAG AA):

| Text | On | Min ratio |
|---|---|---|
| `--color-ink` | bg / paper / any pastel card | 10.4 (measured worst) |
| `--color-ink-2` | bg / paper / any pastel card | 6.05 |
| `--color-muted` | bg / paper / any pastel card | 4.70 (worst = mint) |
| `--color-focus` | bg | 4.29 (ring, needs ≥3) |
| `--color-ok` / `--color-warn` / `--color-over` | bg | 4.52 / 5.10 / 5.76 |

If any new value drops below these, revert that value — do not "improve" the palette.

---

## What changes

**Scope: appearance only.** `src/styles.css` + at most one tiny new CSS-only file if needed. No JSX, no routes, no copy, no handler, no id, no storage key.

### 1. Paper, not glass
- Ground/bg/paper move from the pale gray-green to **cream paper**: `#d9cfbc` / `#f4eee1` / `#fdf9f0`.
- Cards get a **1px hand-drawn-ish edge** instead of a pure box: keep `border-radius` in the existing 20–28px range, add a hairline `--color-rule` border and a *soft* shadow (already tokenised: `--shadow`, `--shadow-float`). Ghibli reads as ink on paper, not floating glass — reduce blur, keep a faint offset.
- Add **grain**: one `body::before` (or `.app::before`) fixed-position overlay at `opacity` ≈ 0.035 with a tiny inline SVG `feTurbulence` noise, `pointer-events:none`, `z-index:0`. Must not sit above content (`z-index` below cards) and must not affect hit-testing. This is the one allowed "texture" addition.

### 2. Storybook type
- Declare **two families**: a serif for display (`Georgia, "Palatino Linotype", "Book Antiqua", serif`) on `h1`, `h2`, `.big-num`, `.card-title`; the existing system sans stays for body, buttons, inputs, nav.
- Do **not** make body text serif — it hurts scanability on a phone.
- If any display rule goes italic, add `font-synthesis: none;` on that rule (sloplint 38ii).
- Keep tabular numerals on all numbers (`.big-num`, stats) — a serif must not break alignment.

### 3. Pastel cards, softer
- Pastel tokens move to the Ghibli set: lime `#d4e8a8`, lime-soft `#ecefc8`, mint `#b9e0c7`, yellow `#f8ecc0`, lavender `#e2ddec`, teal `#d6e9dd`, peach `#fadec8`.
- Pastel cards keep the ink text colour, not white.
- Dark theme must mirror all of it (warm near-black `#14110d` / `#1a1613` / `#221d18`, pastels darkened so `--color-muted` stays ≥4.5 — coordinator measured: pastels must be at or below the luminance of `#38441f`, and dark `--color-muted` must be `#bab0a0` or lighter).

### 4. Ink, not chrome
- Buttons/pills that are currently black stay dark, but switch to **warm ink** `#2b2620` (light) — matches paper. Dark theme keeps a light-on-dark pill.
- `--color-focus` becomes `#4a7d14` (measured 4.29 on cream; the old `#4f8a17` was 3.58 on cream and would fail).

### 5. Do not
- Do not touch JSX, routes, nav structure, copy, `id`s, localStorage/IndexedDB keys.
- Do not add a dependency, a webfont request, or an external image.
- Do not reintroduce gradients on `.highlight` (single-hue ruling stands).
- Do not change layout, spacing scale, or the 430px max width.
- Do not rename tokens — same names, new values, both themes.
- Do not put grain over the bottom nav or the fixed input bar in a way that blurs them.

---

## Done criteria

1. `node <profile>/skills/creative/hallmark/scripts/sloplint.mjs src/styles.css --scope app` → **0 FAIL, 0 REFLEX, 0 WARN**. Paste the count line verbatim.
2. `npm run build` → success, paste the `built in` line.
3. `npx vitest run` → **56 passed**. Paste the `Tests` line.
4. Every contrast pair in the table above still passes (compute, don't eyeball).
5. Both themes still resolve: `:root` and `:root[data-theme="dark"]` must declare the **same token names** — assert with a script, list any name present in one but not the other (must be empty).
6. Report: files changed, token count before/after, the 3 gate lines, and anything you refused.

Do **not** start a dev/preview server, do not curl, do not open a browser — the coordinator verifies in the browser.
