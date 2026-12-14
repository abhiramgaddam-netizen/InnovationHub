-- 004: notification centre, and sharing courses with colleagues (assigned -> done -> verified).
-- Run once in Supabase: SQL Editor -> New query -> paste this file -> Run. Safe to re-run.

-- What a person switched off: 'tools' (new tools from colleagues), 'courses' (course updates), 'email'
alter table public.profiles add column if not exists muted text[] not null default '{}';

create table if not exists public.notifications (
  id         bigserial primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  kind       text not null,
  title      text not null,
  body       text not null default '',
  link       text not null default '',   -- 'received', 'sent' or 'tool:<id>'
  read       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

-- One row per "share": a course one person sends to one or more colleagues
create table if not exists public.course_shares (
  id         bigserial primary key,
  sender_id  uuid not null references public.profiles (id) on delete cascade,
  title      text not null check (char_length(title) between 1 and 150),
  url        text not null check (url ~* '^https?://' and char_length(url) <= 300),
  message    text not null default '' check (char_length(message) <= 500),
  due        date,
  email      boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists course_shares_sender_idx on public.course_shares (sender_id, created_at desc);

-- Each colleague's progress on a shared course
create table if not exists public.course_people (
  share_id    bigint not null references public.course_shares (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  status      text not null default 'assigned' check (status in ('assigned', 'done', 'verified')),
  note        text not null default '' check (char_length(note) <= 500),  -- from the colleague when done
  feedback    text not null default '' check (char_length(feedback) <= 500),  -- from the sender
  done_at     timestamptz,
  verified_at timestamptz,
  primary key (share_id, user_id)
);
create index if not exists course_people_user_idx on public.course_people (user_id);

-- No policies: only the hub's server can use these tables.
alter table public.notifications enable row level security;
alter table public.course_shares enable row level security;
alter table public.course_people enable row level security;
grant select, insert, update, delete on public.notifications, public.course_shares, public.course_people to service_role;
grant usage, select on all sequences in schema public to service_role;
