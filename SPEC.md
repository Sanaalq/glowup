# GlowUp — SPEC (source of truth for every agent)

Every agent (Coder, UI/UX, Reviewer) reads this file first. It wins over any chat brief.

## [OWNER] Design rule — Hallmark, always
The owner (Sana) wants the app to look designed, not AI-generated ("biar app ga AIslop").
**Every UI change in this project goes through the `hallmark` skill. No exceptions.**

- Skill: `hallmark`, at `C:/Users/USER/AppData/Local/hermes/profiles/sphinx/skills/creative/hallmark/SKILL.md`. Load it with skill_view(name='hallmark') before touching UI.
- This is an **app screen** (a daily tool, not a marketing page), so read `references/flow.md` § App screens. Marketing rules (hero, fold, sections, word budget, stand-in photos) do NOT apply. The Floor and every other gate DO.
- The app already exists, so the owner-approved verb is **`redesign`** (polish in place: tokens, colour, type, motion, states, focus). Read `references/redesign.md` first. Keep content, routes, data and wiring. Never restructure on your own: print structural findings for the coordinator.
- Before handing back ANY UI change, run:
  `node C:/Users/USER/AppData/Local/hermes/profiles/sphinx/skills/creative/hallmark/scripts/sloplint.mjs src/styles.css --scope app`
  Fix every FAIL. Fix or waive (with a written reason) every REFLEX. Paste the final count line in your report.
- Gate highlights the current code breaks (measured below): every colour through a `:root` token, no pure `#fff`/`#000`, no `transition: all`, `overflow-x: clip` on html and body, `:focus-visible` on every control, `prefers-reduced-motion` fallback, no emoji as icons, no eyebrow or tracked caps, tabular figures on numbers, `text-wrap: balance` on heads, the Hallmark stamp as the first CSS line.

## Verified current state (measured by coordinator, 2026-11-30)
`sloplint src/styles.css --scope app` → **87 FAIL, 5 WARN**:

| Gate | Count | What |
|---|---|---|
| 48 | 61 | colour literal outside tokens |
| 7a | 21 | pure `#fff` |
| 34 | 3 | overflow-x |
| 20 | 1 | missing Hallmark stamp |
| 10a | 1 | transition/animated property |
| WARN 29 | 1 | blurred orb on `.hero::before` (onboarding) |
| WARN F3 | 1 | no `text-wrap: balance` on heads |
| WARN F5 | 1 | icon-in-coloured-circle `.icon-btn` |
| WARN F6 | 2 | `.big-num` without tabular figures |

Emoji used as icons: 37 occurrences across `src/pages` + `src/App.jsx` (nav, category cards, buttons). Floor rule 11 forbids emoji as icons.

## App facts (do not "fix" these)
- Vite + React (JS), HashRouter, served by `vite preview` at http://127.0.0.1:5300 (serves `dist` from disk).
- English UI. Money in Rupiah.
- Bottom nav: Routine · Target · Home (center) · Money · Summary. Home keeps its Targets and Money summary cards.
- 56 unit tests pass (`npx vitest run`).

## Data contract (owner has real data — never lose it)
- localStorage key `glowup:v1`, state `v: 4`. Photos in IndexedDB `glowup`. Do not rename either.
- Schema changes go through the pure `migrate(state)` in `src/store.js`, guarded by `v`, idempotent.
- Keep record ids. Never rewrite user-written values.
- Money: one parser `parseAmount` for every amount field. Dates: `parseKey` / `todayKey`, never `new Date('YYYY-MM-DD')`. Monthly maths: `monthsUntil`.

## Gates for every implementer
Run only `npm run build`, `npx vitest run`, and the sloplint command above. Do NOT start a dev/preview server, curl, or open a browser — the coordinator verifies in Chrome.

## Feature roadmap (agreed with owner 2026-12-05)

Ordered by what actually changes daily use, not by what is fun to build.

1. **PWA** — installable to the phone home screen, offline, no browser chrome. Currently zero: no `manifest.json`, no service worker. Two small files. This is the one that turns the app from a localhost demo into a tool. *Do first.*
2. **Counter tasks** — `toggleTask` is boolean today, so "Drink 2L water" can only be done/not-done. Add `target`+`value` per task, a +1 control, auto-complete at target. Unlocks water, pages, reps, steps.
3. ~~Dark mode~~ — **DONE 2026-12-05**. `src/theme.js` (new, ~25 lines) writes `data-theme="light"|"dark"` on `<html>`, resolving `system` against the OS media query; `styles.css` gained one `:root[data-theme="dark"]` token block (no duplicated `@media`). Settings has a System / Light / Dark picker. Stored in its own key `glowup:theme` so Export/Reset never touch it. Two new tokens (`--color-on-accent`, `--color-on-danger`) keep the right text colour on lime and red fills in both themes. **Verified:** sloplint 0/0/0, build ✓, 56/56 unit tests, 32/32 contrast checks across 7 screens × 4 schemes (light, dark, system-light, system-dark), 7/7 picker interaction checks, 10/10 persisted-preference checks, screenshots 228→41 mean luma (99.7% of pixels differ).
4. **Streak grace** — one skip day per week so a single missed day does not wipe a 40-day run. Harsh streak apps get abandoned.
5. **Salary split (50/30/20)** — `monthReport`/`budgetStatus` already exist in `money.js`. Auto-allocate incoming salary into needs/wants/save. Ties money to the saving goals.
6. **AWS CCP countdown + practice-score log** — days-until-exam on Home, recorded tryout scores over time.

Rejected, do not build: cloud sync (needs a backend + auth, breaks the no-backend rule), social/sharing, badge gamification, "AI coach" (per-call cost, invents advice).

## Open work
0z. **Ghibli paper pass (owner request 2026-12-05, TRIAL)** — owner asked for an "anime-ish" layout as a reference for the daily-tracking pages and picked the direction **Ghibli / soft — pastel cards, hand-drawn lines, paper texture** from a clarify form. Scope ruling: **appearance only**, one revertable pass, no JSX/route/copy/id/storage change, no new dependency, no webfont, no external image. Plan lives in `SPEC-ANIME.md` (verbatim brief + measured VERIFIED FACTS table). Design doc `UI-SPEC-ANIME.md` from the UI/UX agent; implementation in `src/styles.css` from the Coder agent. Backup of the pre-pass stylesheet: `.backup/styles.css.pre-anime.bak`. Affected screens: Home, Category, Summary (daily tracking only — Money/Settings/Routine untouched). Revert = `cp .backup/styles.css.pre-anime.bak src/styles.css`.
0y. **Owner correction 2026-12-05:** *"kerjasamasama agent lain ya sayang"* — the owner reaffirmed that Sphinx coordinates only; all coding/UI work goes to specialist agents. Coordinator must not hand-edit app code, even during a fast experiment.
0. **UI-SPEC.md** written (Hallmark polish spec). Coordinator rulings on its §5 structural findings — all **DEFERRED, do not build in this pass**: (1) sheet focus trap/Esc/aria-modal, (2) replacing native alert/confirm/prompt, (3) filters in the URL, (4) photo loading skeleton, (5) one-primary-per-screen pill audit. They change behaviour; this pass is appearance-only.
1. ~~Hallmark polish of the existing UI (the 87 FAIL above)~~ — **DONE 2026-12-05**. `src/styles.css` rewritten against `UI-SPEC.md`: 55 `:root` tokens, 0 colour literals, emoji→`Icon.jsx` line icons (0 emoji left in JSX), 2px `--color-focus` ring, tabular numerals, explicit transitions, `overflow-x: clip`, `100vw`→`%`, onboarding orb removed, reduced-motion block, `.icon`/`.card-icon`/`.inline` utilities. sloplint `--scope app`: **0 FAIL / 0 REFLEX / 0 WARN**. Build ✓, 56/56 tests ✓, 10/10 Chrome a11y/focus checks ✓, 6/6 layout audits ✓ (no overlap, clip, or overflow at 390px).
2. Gmail transaction sync — blocked on the owner creating a Gmail App Password (`CARA-SAMBUNG-GMAIL.md`, `.env.local`).
3. Kuliah: class schedule + assignments & deadlines — not started.
4. Flashcards — not started.
