-- Finance email capture. Run this once in Supabase → SQL Editor, after schema.sql.
-- Tells the daily cron which user's state row to merge bank emails into. The SPA will
-- insert its own row later; for now, insert the owner's user_id by hand (see README-finance).

create table if not exists public.finance_target (
  user_id uuid primary key references auth.users on delete cascade
);

alter table public.finance_target enable row level security;

drop policy if exists "own target" on public.finance_target;
create policy "own target" on public.finance_target
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "own target insert" on public.finance_target;
create policy "own target insert" on public.finance_target
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- RLS filters rows; GRANT decides whether the role may touch the table at all.
grant usage on schema public to anon, authenticated;
revoke all on public.finance_target from anon;
grant select, insert on public.finance_target to authenticated;

-- Confirm: must return one row with can_read = true.
select 'finance part done' as result,
       has_table_privilege('authenticated', 'public.finance_target', 'select,insert') as can_read;