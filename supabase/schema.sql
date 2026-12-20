-- Untangle OS — Supabase Schema
-- Run this in the Supabase Dashboard -> SQL Editor.
-- Safe to run again: every statement creates only what is missing or replaces a policy/function.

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

-- Visitors can only add themselves. Nobody can list the table through the public API
-- (an old policy here let anyone read every email). The server reads it through the
-- two functions below, which return only a count, or one referral code.
drop policy if exists "Anyone can read waitlist referral_code" on public.waitlist;

create or replace function public.waitlist_count()
returns bigint
language sql
security definer
set search_path = ''
as $$
  select count(*) from public.waitlist;
$$;

create or replace function public.waitlist_referral_code(p_email text)
returns text
language sql
security definer
set search_path = ''
as $$
  select referral_code from public.waitlist where email = lower(trim(p_email)) limit 1;
$$;

revoke all on function public.waitlist_count() from public;
revoke all on function public.waitlist_referral_code(text) from public;
grant execute on function public.waitlist_count() to anon, authenticated;
grant execute on function public.waitlist_referral_code(text) to anon, authenticated;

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
  -- Signed-out visitors log without a user; signed-in users only as themselves
  with check (user_id is null or user_id = auth.uid());

create index if not exists analytics_events_name_created_idx
  on public.analytics_events (event_name, created_at desc);

-- 4. Accountability Buddies (live backend, privacy-safe summary stats only)
create table if not exists public.buddy_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  email text not null,
  buddy_code text unique not null,
  tasks_done_today int not null default 0,
  priorities_done_today int not null default 0,
  priorities_total_today int not null default 0,
  active_days_week int not null default 0,
  energy_level int not null default 60,
  day_closed_today boolean not null default false,
  last_seen_at timestamptz not null default now(),
  watching_user_id uuid references auth.users(id) on delete set null,
  shared_data jsonb not null default '{}'::jsonb,
  sharing_settings jsonb not null default '{"today": true, "paths": true, "dump": true, "vision": true}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Safe migrations for existing deployments
alter table public.buddy_profiles add column if not exists last_seen_at timestamptz not null default now();
alter table public.buddy_profiles add column if not exists watching_user_id uuid references auth.users(id) on delete set null;
alter table public.buddy_profiles add column if not exists shared_data jsonb not null default '{}'::jsonb;
alter table public.buddy_profiles add column if not exists sharing_settings jsonb not null default '{"today": true, "paths": true, "dump": true, "vision": true}'::jsonb;

create table if not exists public.buddy_daily_history (
  user_id uuid not null references auth.users(id) on delete cascade,
  day_date date not null,
  tasks_done int not null default 0,
  priorities_done int not null default 0,
  priorities_total int not null default 0,
  energy_level int not null default 60,
  day_closed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, day_date)
);

create index if not exists buddy_daily_history_user_date_idx
  on public.buddy_daily_history (user_id, day_date desc);

alter table public.buddy_daily_history enable row level security;

drop policy if exists "Users can read own or connected buddy history" on public.buddy_daily_history;
create policy "Users can read own or connected buddy history"
  on public.buddy_daily_history
  for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.buddies b
      where b.status = 'accepted'
        and ((b.requester_id = auth.uid() and b.addressee_id = buddy_daily_history.user_id)
          or (b.addressee_id = auth.uid() and b.requester_id = buddy_daily_history.user_id))
    )
  );

drop policy if exists "Users can insert own buddy history" on public.buddy_daily_history;
create policy "Users can insert own buddy history"
  on public.buddy_daily_history
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own buddy history" on public.buddy_daily_history;
create policy "Users can update own buddy history"
  on public.buddy_daily_history
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists buddy_profiles_email_lower_idx
  on public.buddy_profiles (lower(email));

create table if not exists public.buddies (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('pending', 'accepted')) default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);

create index if not exists buddies_requester_idx on public.buddies (requester_id);
create index if not exists buddies_addressee_idx on public.buddies (addressee_id);

create table if not exists public.buddy_nudges (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references auth.users(id) on delete cascade,
  to_user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('kudos', 'check_in', 'celebrate')) default 'kudos',
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists buddy_nudges_to_created_idx
  on public.buddy_nudges (to_user_id, created_at desc);

alter table public.buddy_profiles enable row level security;
alter table public.buddies enable row level security;
alter table public.buddy_nudges enable row level security;

-- Users can read their own buddy profile or any user connected via buddies
drop policy if exists "Users can read own or connected buddy profiles" on public.buddy_profiles;
create policy "Users can read own or connected buddy profiles"
  on public.buddy_profiles
  for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.buddies b
      where (b.requester_id = auth.uid() and b.addressee_id = buddy_profiles.user_id)
         or (b.addressee_id = auth.uid() and b.requester_id = buddy_profiles.user_id)
    )
  );

drop policy if exists "Users can insert own buddy profile" on public.buddy_profiles;
create policy "Users can insert own buddy profile"
  on public.buddy_profiles
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own buddy profile" on public.buddy_profiles;
create policy "Users can update own buddy profile"
  on public.buddy_profiles
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Buddy connections
drop policy if exists "Users can read own buddy connections" on public.buddies;
create policy "Users can read own buddy connections"
  on public.buddies
  for select
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "Users can create buddy requests" on public.buddies;
create policy "Users can create buddy requests"
  on public.buddies
  for insert
  with check (auth.uid() = requester_id and status = 'pending');

drop policy if exists "Addressee can accept buddy request" on public.buddies;
create policy "Addressee can accept buddy request"
  on public.buddies
  for update
  using (auth.uid() = addressee_id)
  with check (auth.uid() = addressee_id);

drop policy if exists "Users can delete own buddy connections" on public.buddies;
create policy "Users can delete own buddy connections"
  on public.buddies
  for delete
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

-- Buddy nudges / cheers (between accepted buddies only)
drop policy if exists "Users can read own buddy nudges" on public.buddy_nudges;
create policy "Users can read own buddy nudges"
  on public.buddy_nudges
  for select
  using (auth.uid() = to_user_id or auth.uid() = from_user_id);

drop policy if exists "Users can send nudges to accepted buddies" on public.buddy_nudges;
create policy "Users can send nudges to accepted buddies"
  on public.buddy_nudges
  for insert
  with check (
    auth.uid() = from_user_id
    and exists (
      select 1 from public.buddies b
      where b.status = 'accepted'
        and ((b.requester_id = auth.uid() and b.addressee_id = to_user_id)
          or (b.addressee_id = auth.uid() and b.requester_id = to_user_id))
    )
  );

-- Exact-match lookup RPC: finds ONE Untangle user by email or buddy code without exposing the user directory
create or replace function public.find_buddy_target(p_query text)
returns table (
  user_id uuid,
  display_name text,
  buddy_code text
)
language sql
security definer
set search_path = ''
as $$
  select bp.user_id, bp.display_name, bp.buddy_code
  from public.buddy_profiles bp
  where lower(bp.email) = lower(trim(p_query))
     or upper(bp.buddy_code) = upper(trim(p_query))
  limit 1;
$$;

revoke all on function public.find_buddy_target(text) from public;
grant execute on function public.find_buddy_target(text) to authenticated;

-- 5. Retention (cohorts by first-seen day; read in the Supabase SQL editor, never by the app)
-- Every event carries properties.anon_id, first_seen (YYYY-MM-DD), cohort_week and day_n.
-- "active_day" is logged once per device per local day when a task is finished (the core action),
-- "activation_reached" once per device on the first finished task.
-- Day N retention = devices active on day N / devices in the cohort.
create index if not exists analytics_events_anon_idx
  on public.analytics_events ((properties->>'anon_id'));

create or replace view public.retention_by_cohort_week
with (security_invoker = true) as
with devices as (
  select properties->>'anon_id' as anon_id,
         min((properties->>'first_seen')::date) as first_seen
  from public.analytics_events
  where properties ? 'anon_id' and properties ? 'first_seen'
  group by 1
),
active as (
  select distinct properties->>'anon_id' as anon_id, (properties->>'day_n')::int as day_n
  from public.analytics_events
  where event_name = 'active_day'
),
activated as (
  select distinct properties->>'anon_id' as anon_id
  from public.analytics_events
  where event_name = 'activation_reached'
)
select
  date_trunc('week', d.first_seen)::date as cohort_week,
  count(*) as devices,
  count(*) filter (where d.anon_id in (select anon_id from activated)) as activated,
  count(distinct a.anon_id) filter (where a.day_n = 1) as d1_active,
  count(distinct a.anon_id) filter (where a.day_n = 7) as d7_active,
  count(distinct a.anon_id) filter (where a.day_n = 14) as d14_active,
  count(distinct a.anon_id) filter (where a.day_n = 30) as d30_active,
  round(100.0 * count(distinct a.anon_id) filter (where a.day_n = 7) / nullif(count(distinct d.anon_id), 0), 1) as d7_pct,
  round(100.0 * count(distinct a.anon_id) filter (where a.day_n = 30) / nullif(count(distinct d.anon_id), 0), 1) as d30_pct
from devices d
left join active a on a.anon_id = d.anon_id
group by 1
order by 1 desc;

-- Same, split by the setup answer (priority_limit_set from setup) to compare 1 / 2 / 3 priority days,
-- and by whether the evening reminder was turned on.
create or replace view public.retention_by_segment
with (security_invoker = true) as
with devices as (
  select properties->>'anon_id' as anon_id,
         min((properties->>'first_seen')::date) as first_seen
  from public.analytics_events
  where properties ? 'anon_id' and properties ? 'first_seen'
  group by 1
),
setup_limit as (
  select distinct on (properties->>'anon_id') properties->>'anon_id' as anon_id,
         properties->>'limit' as priority_limit
  from public.analytics_events
  where event_name = 'priority_limit_set' and properties->>'source' = 'setup'
  order by properties->>'anon_id', created_at
),
reminder as (
  select distinct properties->>'anon_id' as anon_id
  from public.analytics_events
  where event_name = 'reminder_enabled'
),
active as (
  select distinct properties->>'anon_id' as anon_id, (properties->>'day_n')::int as day_n
  from public.analytics_events
  where event_name = 'active_day'
)
select
  coalesce(s.priority_limit, 'skipped setup') as setup_priority_limit,
  (r.anon_id is not null) as reminder_on,
  count(distinct d.anon_id) as devices,
  count(distinct a.anon_id) filter (where a.day_n = 7) as d7_active,
  round(100.0 * count(distinct a.anon_id) filter (where a.day_n = 7) / nullif(count(distinct d.anon_id), 0), 1) as d7_pct
from devices d
left join setup_limit s on s.anon_id = d.anon_id
left join reminder r on r.anon_id = d.anon_id
left join active a on a.anon_id = d.anon_id
group by 1, 2
order by 1, 2;

-- security_invoker + no select policy on analytics_events: only the service role / SQL editor can read these
revoke all on public.retention_by_cohort_week from anon, authenticated;
revoke all on public.retention_by_segment from anon, authenticated;

-- Refresh PostgREST schema cache so the new tables and RPC are available immediately
notify pgrst, 'reload schema';
