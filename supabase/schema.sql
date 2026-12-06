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
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Progress photos: private bucket, one folder per user id.
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

drop policy if exists "own photos" on storage.objects;
create policy "own photos" on storage.objects
  for all
  using (bucket_id = 'photos' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'photos' and auth.uid()::text = (storage.foldername(name))[1]);