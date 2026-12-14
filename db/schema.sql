-- Tecnics AI Innovation Hub: community features (accounts, shared tools, likes, comments, views, leaderboard)
-- Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste this file -> Run.
-- Safe to re-run.
--
-- The server talks to these tables with the service-role key, which bypasses row-level security.
-- RLS is switched on with NO policies, so the public anon key (sent to browsers for login)
-- cannot read or write any of these tables directly.

-- People ---------------------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  name        text not null default '',
  dept        text not null default '',
  role        text not null default 'all' check (role in ('all', 'dev', 'mgmt', 'mkt', 'sales')),
  interests   text[] not null default '{}',
  is_admin    boolean not null default false,
  onboarded   boolean not null default false,
  created_at  timestamptz not null default now()
);
-- Sections a person switched off at sign-up or in their profile (news, tools, oss, learn, prompts, bench, digest, leaderboard)
alter table public.profiles add column if not exists hidden_sections text[] not null default '{}';

-- Tools shared by employees (curated tools stay in public/content.js, ids "c-<slug>") ----------
create table if not exists public.tools (
  id          text primary key default ('u-' || substr(md5(random()::text || clock_timestamp()::text), 1, 10)),
  name        text not null check (char_length(name) between 1 and 80),
  url         text not null check (url ~* '^https?://' and char_length(url) <= 300),
  kind        text not null check (kind in ('repo', 'agent', 'app')),
  description text not null default '' check (char_length(description) <= 500),
  roles       text[] not null default '{all}',
  tags        text[] not null default '{}',
  owner_id    uuid references public.profiles (id) on delete set null,
  status      text not null default 'live' check (status in ('live', 'hidden')),
  created_at  timestamptz not null default now()
);
create index if not exists tools_owner_idx on public.tools (owner_id);

-- tool_id below is plain text (no foreign key) so it can point at either a curated tool ("c-...")
-- or an employee tool ("u-..."). The server cleans these rows up when an employee tool is deleted.

-- Per-person opt in / opt out
create table if not exists public.tool_prefs (
  user_id  uuid not null references public.profiles (id) on delete cascade,
  tool_id  text not null,
  pref     text not null check (pref in ('pinned', 'hidden')),
  primary key (user_id, tool_id)
);

-- One like per person per tool
create table if not exists public.likes (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  tool_id    text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, tool_id)
);
create index if not exists likes_tool_idx on public.likes (tool_id);

create table if not exists public.comments (
  id         bigserial primary key,
  tool_id    text not null,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  text       text not null check (char_length(text) between 1 and 500),
  deleted    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists comments_tool_idx on public.comments (tool_id, created_at);

-- A view = one person opening a tool on one day (opening it 10 times on the same day counts once)
create table if not exists public.views (
  tool_id text not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  day     date not null default current_date,
  primary key (tool_id, user_id, day)
);
create index if not exists views_day_idx on public.views (day);

-- Leaderboard numbers per tool, all-time and last 30 days ----------------------------------------
create or replace view public.tool_stats as
with ids as (
  select tool_id from public.likes
  union select tool_id from public.views
  union select tool_id from public.comments where not deleted
)
select
  ids.tool_id,
  (select count(*) from public.likes l where l.tool_id = ids.tool_id)::int                                            as likes,
  (select count(*) from public.views v where v.tool_id = ids.tool_id)::int                                            as views,
  (select count(*) from public.comments c where c.tool_id = ids.tool_id and not c.deleted)::int                       as comments,
  (select count(*) from public.likes l where l.tool_id = ids.tool_id and l.created_at > now() - interval '30 days')::int  as likes_30d,
  (select count(*) from public.views v where v.tool_id = ids.tool_id and v.day > current_date - 30)::int              as views_30d,
  (select count(*) from public.comments c where c.tool_id = ids.tool_id and not c.deleted
                                           and c.created_at > now() - interval '30 days')::int                         as comments_30d
from ids;

alter table public.profiles   enable row level security;
alter table public.tools      enable row level security;
alter table public.tool_prefs enable row level security;
alter table public.likes      enable row level security;
alter table public.comments   enable row level security;
alter table public.views      enable row level security;
-- The view runs with the caller's rights, so anon can't read it either.
alter view public.tool_stats set (security_invoker = true);

-- Make yourself an admin after your first sign-in:
--   update public.profiles set is_admin = true where email = 'you@company.com';

-- Let the hub's server (service_role key) use these tables. Newer Supabase projects don't grant this
-- automatically; without it every request fails with "permission denied for table ...".
-- Browsers (anon / authenticated) get no access.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;

-- Server-side store for the weekly digest
create table if not exists public.app_cache (
  key   text primary key,
  value jsonb not null
);
alter table public.app_cache enable row level security;  -- no policies: only the server can use it
grant select, insert, update, delete on public.app_cache to service_role;
