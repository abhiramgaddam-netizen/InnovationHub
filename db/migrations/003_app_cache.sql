-- 003: a small store for things the server used to keep in files (the weekly digest).
-- Run once in Supabase: SQL Editor -> New query -> paste this file -> Run. Safe to re-run.
create table if not exists public.app_cache (
  key   text primary key,
  value jsonb not null
);
alter table public.app_cache enable row level security;  -- no policies: only the server can use it
grant select, insert, update, delete on public.app_cache to service_role;
