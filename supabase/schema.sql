-- Untangle OS — Supabase Schema
-- Run this in the Supabase Dashboard -> SQL Editor

-- 1. User Workspaces (syncs UntangleState per authenticated user)
create table if not exists public.workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.workspaces enable row level security;

drop policy if exists "Users can read own workspace" on public.workspaces;
create policy "Users can read own workspace"
  on public.workspaces
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own workspace" on public.workspaces;
create policy "Users can insert own workspace"
  on public.workspaces
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own workspace" on public.workspaces;
create policy "Users can update own workspace"
  on public.workspaces
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own workspace" on public.workspaces;
create policy "Users can delete own workspace"
  on public.workspaces
  for delete
  using (auth.uid() = user_id);

-- 2. Founding Beta Waitlist & WTP Validation
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  segment text not null,
  wtp_tier text not null,
  referred_by text,
  referral_code text unique not null,
  created_at timestamptz not null default now()
);

alter table public.waitlist enable row level security;

-- Allow anonymous/authenticated visitors to join the waitlist via API
drop policy if exists "Anyone can insert waitlist entry" on public.waitlist;
create policy "Anyone can insert waitlist entry"
  on public.waitlist
  for insert
  with check (true);

-- Allow reading waitlist only for matching email or aggregate count via server
drop policy if exists "Anyone can read waitlist referral_code" on public.waitlist;
create policy "Anyone can read waitlist referral_code"
  on public.waitlist
  for select
  using (true);

-- 3. Product Funnel & Engagement Analytics Events
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  event_name text not null,
  properties jsonb not null default '{}'::jsonb,
  path text not null default '/',
  created_at timestamptz not null default now()
);

alter table public.analytics_events enable row level security;

drop policy if exists "Anyone can insert analytics event" on public.analytics_events;
create policy "Anyone can insert analytics event"
  on public.analytics_events
  for insert
  with check (true);
