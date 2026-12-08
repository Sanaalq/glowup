# Supabase setup — GlowUp

Project ref: `hfebkemyvcqpmnjkjsls`

Two parts. Part 1 is SQL, Part 2 is clicks. Both are idempotent.

## Part 1 — database (SQL Editor)

Paste the whole of `supabase/schema.sql` into Supabase → **SQL Editor** → **New query** → **Run**.

Expect the last line of the output to be:

| result | can_write |
|---|---|
| part 1 done | true |

If `can_write` is `false`, the GRANTs did not apply — re-run and read the red error text.

## Part 2 — storage bucket (Dashboard)

Storage settings are not reliably scriptable from the SQL editor (policy creation on
`storage.objects` needs ownership, and one failed line rolls back the whole script), so
this part is done with clicks.

1. **Storage** → **New bucket**
   - Name: `photos`
   - **Public: OFF** (must stay private)
   - Create.

2. Still in **Storage**, open the `photos` bucket → **Policies** → **New policy**
   → **For full customization** (or "Create policy").

   Fill the form:
   - Policy name: `own photos`
   - Allowed operation: `ALL`
   - Target roles: `authenticated`
   - **Description: leave empty**
   - **USING expression** and **WITH CHECK expression**: paste ONLY this one line
     into each of the two code boxes (it is an expression, not a statement — no
     `create policy`, no comment lines, no markdown):

```
(bucket_id = 'photos' AND (storage.foldername(name))[1] = auth.uid()::text)
```

   Do not paste the README, and do not paste a full `create policy ...;` statement
   into those boxes: both produce `syntax error`. The form already supplies
   `CREATE POLICY` around whatever you type.

That policy means: a signed-in user can only touch objects inside a folder named with
their own user id, because the app uploads to `<user_id>/<photo_id>`.

## Verify from outside

Anon has no privileges by design, so "permission denied" is the **correct** answer to an
anon query — it does not mean the setup failed. Compare against a name that does not
exist instead:

```bash
U=https://hfebkemyvcqpmnjkjsls.supabase.co
K=<publishable key>
H=(-H "apikey: $K" -H "Authorization: Bearer $K")

# 401 / 42501 "permission denied for table state"  = table exists, RLS + grants correct
curl -s -o /dev/null -w "%{http_code}\n" "$U/rest/v1/state?select=user_id&limit=1" "${H[@]}"
# 404 / PGRST205 = contrast case, this one really is missing
curl -s -o /dev/null -w "%{http_code}\n" "$U/rest/v1/zz_missing?select=*&limit=1" "${H[@]}"

# bucket exists -> 403 "new row violates row-level security policy"
# bucket missing -> 404 "Bucket not found"
printf hi > p.txt
curl -s -X POST "$U/storage/v1/object/photos/t.txt" "${H[@]}" \
  -H "Content-Type: text/plain" --data-binary @p.txt; rm -f p.txt
```

The only thing anon cannot prove is the signed-in path: that needs a real 6-digit code
in the app (Settings → Sync). That is the actual end-to-end test.

## Key facts

- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` live in `.env.local` (local) and in
  Vercel → Settings → Environment Variables → Production.
- The publishable/anon key is public by design — it ships in the browser bundle.
  It is protected by RLS, not by secrecy. **Never** put the `service_role` key or the
  database password in the frontend or in chat.
- Login is a 6-digit email code, not a magic link: a magic link returns a `#` fragment
  and HashRouter would swallow it.
- Free tier pauses a project after 7 days without activity; restore from the dashboard,
  data is kept.