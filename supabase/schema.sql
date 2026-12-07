-- GlowUp cloud sync schema.
-- Run this once in Supabase → SQL Editor.

-- One row per user holding the whole app state as JSON.
-- Deliberately a single jsonb blob: the app's state is one object already,
-- and normalising 15 entities buys nothing at this size.
create table if not exists public.state (
  user_id    uuid primary key references auth.users on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.state enable row level security;

drop policy if exists "own state" on public.state;
create policy "own state" on public.state
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- RLS filters rows; GRANT decides whether the role may touch the table at all.
-- Both are needed: without this, the API answers 42501 permission denied.
-- Anonymous (signed-out) users get nothing — every read happens after login.
grant usage on schema public to anon, authenticated;
revoke all on public.state from anon;
grant select, insert, update, delete on public.state to authenticated;

-- Progress photos (bucket + policy) are NOT in this file on purpose: creating a
-- policy on storage.objects needs ownership the SQL editor may not have, and one
-- failing line rolls back the entire script — which is why the GRANTs above never
-- applied. Do storage from the Dashboard instead (see README).

-- Confirm: must return one row with can_write = true.
select 'part 1 done' as result,
       has_table_privilege('authenticated', 'public.state', 'select,insert,update') as can_write;