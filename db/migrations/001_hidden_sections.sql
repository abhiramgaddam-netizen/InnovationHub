-- 001: sections a person switched off at sign-up or on their profile page
-- (news, tools, oss, learn, prompts, bench, digest, leaderboard).
-- Run once in Supabase: SQL Editor -> New query -> paste this file -> Run. Safe to re-run.
alter table public.profiles add column if not exists hidden_sections text[] not null default '{}';
