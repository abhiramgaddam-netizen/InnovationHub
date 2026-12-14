-- 005: colleagues can also send each other tools and agents, not only courses. Run after 004.
-- Run once in Supabase: SQL Editor -> New query -> paste this file -> Run. Safe to re-run.
alter table public.course_shares add column if not exists kind text not null default 'course' check (kind in ('course', 'tool', 'agent'));
