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
   → **For full customization** (or "Create policy"), and paste:

```sql
create policy "own photos" on storage.objects
  for all
  to authenticated
  using (bucket_id = 'photos' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'photos' and auth.uid()::text = (storage.foldername(name))[1]);
```

That policy means: a signed-in user can only touch objects inside a folder named with
their own user id, because the app uploads to `<user_id>/<photo_id>`.

## Verify from outside

```bash
U=https://hfebkemyvcqpmnjkjsls.supabase.co
K=<publishable key>

# must be [] (empty array = table reachable, RLS working, no rows for anon)
curl -s "$U/rest/v1/state?select=user_id&limit=1" -H "apikey: $K" -H "Authorization: Bearer $K"

# must return the bucket JSON, not 404
curl -s "$U/storage/v1/bucket/photos" -H "apikey: $K" -H "Authorization: Bearer $K"
```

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