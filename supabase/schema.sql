-- Supabase schema for English Master AI (Phase 7: Cloud Sync)
-- Run this in your Supabase SQL Editor before enabling cloud sync.

create table if not exists public.user_backups (
  user_id uuid primary key references auth.users (id) on delete cascade,
  snapshot_json jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_backups enable row level security;

create policy "Users can read their own backup"
  on public.user_backups
  for select
  using (auth.uid() = user_id);

create policy "Users can insert their own backup"
  on public.user_backups
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own backup"
  on public.user_backups
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
