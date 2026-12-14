-- 002: let the hub's server (service_role key) read and write the hub's tables.
-- Fixes "permission denied for table profiles" / "permission denied for view tool_stats".
-- Newer Supabase projects don't automatically grant API roles access to tables made in the SQL Editor.
-- Only service_role gets access: browsers (anon / authenticated) still can't read or write these tables.
-- Run once in Supabase: SQL Editor -> New query -> paste this file -> Run. Safe to re-run.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
-- tables added later get the same access automatically
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
