# Finance email capture (Gmail → GlowUp)

A Vercel cron function reads bank notification emails over IMAP, parses them, and merges
new transactions into the user's existing `public.state` jsonb row. Nothing else is
touched: same table, same jsonb shape the SPA writes.

## Env vars to set in Vercel (Settings → Environment Variables, Production)

| Name | What it is |
|---|---|
| `CRON_SECRET` | random string; the function rejects any request whose `Authorization` is not `Bearer <this>`. Vercel sends it automatically on cron invocations when the var exists |
| `GMAIL_USER` | the Gmail address that receives the bank notifications |
| `GMAIL_APP_PASSWORD` | the 16-char Google app password (spaces are stripped; never the account password) |
| `SUPABASE_URL` | `https://<project-ref>.supabase.co` (`VITE_SUPABASE_URL` is accepted as a fallback) |
| `SUPABASE_REFRESH_TOKEN` | owner's session refresh token — the fallback when the service key is unavailable (see below) |
| `SUPABASE_SERVICE_ROLE_KEY` | *optional.* service_role key — server only, must never reach the browser bundle. Used when present; otherwise the cron falls back to the refresh token |

Plus the existing `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, which the SPA needs.

### Why a refresh token instead of the service key

The service_role key is only visible in the Supabase dashboard (Settings → API), so it is
sometimes out of reach. A signed-in user's `refresh_token` is enough: it mints a short-lived
access token for that user, and the `own state` RLS policy then lets the cron read and update
exactly that one row — no broader access than the app itself has.

Supabase does **not** rotate refresh tokens on use (verified: the same token was exchanged
twice successfully), so one token keeps working until it is revoked. It is revoked by a
password change, "sign out all devices", or a manual delete of the session.

Get it once from the browser console while signed in to the app:

```js
JSON.parse(localStorage.getItem('sb-<project-ref>-auth-token')).refresh_token
```

Then set it in Vercel as `SUPABASE_REFRESH_TOKEN`. If it ever dies, the cron logs
`refresh token rejected (400)`, and the fix is to grab a fresh one the same way.

## Schedule

`vercel.json` registers `{"path": "/api/cron/gmail", "schedule": "0 18 * * *"}` — 18:00 UTC
= 01:00 WIB, once a day.

**Hobby plan allows at most one cron run per day.** A more frequent expression is rejected
at deploy time, not silently downgraded. The job is written to be idempotent (dedupe by
Message-ID), so a manual re-trigger or a second run costs nothing.

## What it does, and what it refuses to do

1. Connects to `imap.gmail.com:993`, reads the last 3 days of INBOX (read-only; it never
   marks mail as read and never sends).
2. Runs each message through the parser registry (`lib/finance/parsers/index.js`).
3. **Writes a transaction only when the matching parser has `verified === true`.** Every
   other match is returned under `skipped` with a reason (`unverified-parser`, `unparsed`,
   `parse-error`, `duplicate`, `no-account`, `bad-amount`). A misread amount silently
   corrupts the ledger, so guessing is not allowed.
4. `mergeTransactions` (`lib/finance/merge.js`) skips a candidate whose
   `src: 'imap:<Message-ID>'` is already on a transaction, dedupes inside the batch, maps
   the bank to an account by case-insensitive name match, and skips rather than inventing
   an account.
5. Updates only that user's row: `PATCH /rest/v1/state?user_id=eq.<id>` with the merged
   `data` and a fresh `updated_at`, which is what makes the SPA adopt it. It never
   `upsert`s — the SPA owns row creation.

The target user is the only row in `public.state` — there is one user, so no lookup table
and no uuid to configure. With more than one user, scope the read by `FINANCE_USER_ID`.

`?dry=1` runs the whole pipeline and returns the candidates as JSON without writing.

## Manual steps (the human does these)

1. **Add the env vars above** in Vercel → Settings → Environment Variables → Production,
   then redeploy so the cron picks them up.
2. **Open the app once while signed in**, so a `public.state` row exists for the cron to
   merge into. No SQL to run.
3. **Two Gmail accounts, two jobs.** The finance inbox is `anasaqila333@gmail.com` (that is
   where BCA sends its journals) and that is what `GMAIL_USER` must hold — the Supabase
   auth/SMTP sender is a different account and is unrelated to the cron.

The live cron reads the last 3 days of that inbox. A transaction is written once: a second
run reports it as `duplicate` on its `imap:<Message-ID>` `src`.

## The app can sync on demand

`POST /api/finance/sync` (button: **Sync from email** on the Money page) runs the same
pipeline as the cron, authorised by the signed-in user's Supabase access token instead of
`CRON_SECRET`. It reads the last **7 days** by default (`?days=1..30` to override) so a week
away from the app is still covered, and returns `{added, written, parsed}`.

## BCA is verified (built from 57 real emails)

`lib/finance/parsers/bca.js` is `verified: true` and was written from real
"Internet Transaction Journal" mail (`bca@bca.co.id`), not from guesses:

| Fact | Real value |
|---|---|
| From | `bca@bca.co.id` (any `*@bca.co.id`) |
| Subject | `Internet Transaction Journal` (other BCA mail is ignored) |
| Gate | `Status : Successful` — `Failed` is dropped, no money moved |
| Date | `Transaction Date : 29 Nov 2026 20:36:31`, **WIB**, so 7h is subtracted to get the real instant |
| Amount | `Total Payment` (amount + admin fee = what actually left the account), else `(No )Transfer Amount`, else `Amount` |
| Payee | `Payment to` (QRIS) / `Beneficiary Name` (transfer) / `Name` (e-wallet) |
| Direction | every journal observed is a debit; credits are not guessed, they stay unparsed |

Verified layouts: QRIS Payment, Transfer to BCA Account, e-Wallet top-up (GoPay/DANA).
Category is keyword-mapped from the payee and falls back to `Other` — a wrong category is
one tap to fix, a wrong amount is not.

## Facts still needed before the other parsers can be `verified: true`

Read one real sample per bank and confirm the exact wording; only then change
`verified` and implement `parse()`. A parser that guesses writes wrong money.

- **BSI** (`lib/finance/parsers/bsi.js`)
  - the exact From address (current guess matches `*@bsi.co.id`)
  - Indonesian debit vs credit wording ("Transaksi Debet"/"Pembayaran" vs credit)
  - amount format, and whether the amount is split across lines
  - date source: body vs email header
- **ShopeePay** (`lib/finance/parsers/shopeepay.js`)
  - the exact From address (may be `shopee.co.id`, not `shopeepay.co.id`)
  - "payment" vs "top up / refund" wording, so direction is unambiguous
  - amount format (`Rp25.000` vs `25.000`)
  - date source: body vs email header
- **generic** (`lib/finance/parsers/generic.js`) — never verify this. An `Rp` match is not
  a transaction; it exists only so unresolvable money emails show up in `skipped`.

## Local dry run

```bash
npm run mail:scan     # read-only census of bank-ish emails
npm run mail:ping     # full pipeline, no writes, prints parsed candidates as JSON
```

Both read `.env.local` and never print its values.

## The fixture parser is off in production

`lib/finance/parsers/fixture.js` is `verified: true` but returns `null` unless
`FINANCE_ALLOW_FIXTURE=1` is set. This repo is public, so the fixture trigger
(`fixture@glowup.test` + a JSON body) is world-readable — without that env guard anyone
could inject fake transactions into the ledger. Never set that variable in Vercel; it is
for local end-to-end tests only.

## Known limits

- **Last-write-wins on the state row.** The cron PATCHes the whole jsonb. A change the
  user makes in the same second can be overwritten. At one run a day this is a tiny
  window; fix it by merging server-side inside Postgres if it ever bites.
- **Message-ID is the only dedupe key.** An email re-sent with a new Message-ID (some
  banks do this on forward) would be recorded twice.
- **3-day window.** If Gmail is unreachable for longer than the window, those
  transactions are missed; widen `days` in `lib/finance/pipeline.js` if that happens.
- Gmail app passwords die if the account enables 2FA reset or the password is revoked;
  the function then 500s with a login error and writes nothing.