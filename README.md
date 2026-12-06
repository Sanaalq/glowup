# GlowUp ✨

Daily glow-up tracker (Vite + React, no backend). English UI, mobile-first (max 430px).

## Run

```bash
npm install
npm run dev                                         # development
npm run build && npm run preview -- --port 5300 --host 127.0.0.1   # production preview
# note: on this PC ports 5174-5273 are reserved by Windows (netsh excludedportrange), so 5180 fails with EACCES
npx vitest run                                      # tests (store logic, migration, day summary)
```

## Features

- Onboarding (first run): one "Get started" screen, no name or profile.
- Home: "Today" + date, gear → Settings, today's % + streak ring, 5 pastel category cards (Exercise, Learn, Habits, Skincare, Nutrition) with done/total, and a "Today's photos" card (upload Face/Body, today's thumbnails, link to all photos).
- Category page `#/c/:id`: daily checklist, add (bottom bar), toggle, delete. Tasks are recurring; completion is per local date (YYYY-MM-DD).
- Routine `#/routine`: per-weekday schedule, add/edit/delete routines.
- Summary `#/summary`: this-week %, current + best streak (streak day = ≥80% of tasks done), then day-by-day history (newest first, 14 days + "Show more") with checked and missed tasks per category and that day's photos.
- Photos `#/photos` (from Home): Face/Body gallery (newest first), full view, delete, side-by-side compare of 2 photos with the same tag.
- Settings `#/settings` (gear on Home): export JSON, reset all data.
- Bottom nav: Routine · Home (center) · Summary.

## Data storage

Everything stays in this browser:
- `localStorage` key `glowup:v1` — tasks, daily logs, `onboarded` flag, schema version `v`.
  Older data (with a `name`, Indonesian seed titles) is migrated once on load: kept ids/logs, translated seed titles, "Eat vegetables" moved to Nutrition.
- IndexedDB database `glowup`, store `photos` — photos as Blobs. Old `Muka`/`Badan` tags are shown as Face/Body.

JSON export contains tasks + logs only (**photos are not exported**). Clearing browser data deletes everything.

## Optional cloud sync

Off by default: with no env vars the app is local-only and makes no network calls.

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor.
2. Copy `.env.example` to `.env.local` and fill `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` (add the same two vars in Vercel for deploys).
3. Settings → Sync: enter your email, then the 6-digit code Supabase mails you.

State goes to `public.state` (one jsonb row per user); photos mirror into the private `photos` bucket under `<uid>/<id>`. Local storage stays the source of truth, so the app boots and works offline as before.

## Deploy

Auto-deploy ke Vercel dari branch `master`.
