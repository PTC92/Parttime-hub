-- ============================================================
-- SidelineSwap Hub — Full Schema
-- Run this in the Supabase SQL Editor
-- ============================================================

-- REGISTRATIONS
create table registrations (
  id               bigint generated always as identity primary key,
  fname            text not null,
  lname            text not null,
  email            text not null,
  phone            text not null,
  zip_code         text not null default '',
  region           text not null,
  sports           text[] not null default '{}',
  availability     text not null default '',
  driving_distance text not null default '',
  sports_background text not null default '',
  referral_source  text not null default '',
  status           text not null default 'pending',
  created_at       timestamptz not null default now()
);

-- EVENTS
create table events (
  id         bigint generated always as identity primary key,
  name       text not null,
  date       text not null,
  time       text not null,
  location   text not null,
  region     text not null,
  sport      text not null,
  pay        numeric not null default 20,
  spots      integer not null default 2,
  assigned   text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- MESSAGES
create table messages (
  id         bigint generated always as identity primary key,
  recipient  text not null,
  from_coord boolean not null default true,
  message    text not null,
  created_at timestamptz not null default now()
);

-- PAY LOG
create table pay_log (
  id         bigint generated always as identity primary key,
  person     text not null,
  event_name text not null,
  hours      numeric not null,
  rate       numeric not null default 20,
  total      numeric not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- Row Level Security
-- ============================================================

alter table registrations enable row level security;
alter table events enable row level security;
alter table messages enable row level security;
alter table pay_log enable row level security;

-- Public form can only INSERT registrations
create policy "anon_insert_registrations" on registrations
  for insert to anon with check (true);

-- Authenticated coordinators get full access
create policy "auth_all_registrations" on registrations
  for all to authenticated using (true) with check (true);

create policy "auth_all_events" on events
  for all to authenticated using (true) with check (true);

create policy "auth_all_messages" on messages
  for all to authenticated using (true) with check (true);

create policy "auth_all_pay_log" on pay_log
  for all to authenticated using (true) with check (true);

-- ============================================================
-- RPC Functions (array operations for event assignments)
-- ============================================================

create or replace function assign_staff(event_id bigint, staff_name text)
returns void as $$
  update events set assigned = array_append(assigned, staff_name)
  where id = event_id and not (staff_name = any(assigned));
$$ language sql security definer;

create or replace function unassign_staff(event_id bigint, staff_name text)
returns void as $$
  update events set assigned = array_remove(assigned, staff_name)
  where id = event_id;
$$ language sql security definer;

-- ============================================================
-- Real-time (enable on all tables)
-- ============================================================

alter publication supabase_realtime add table registrations;
alter publication supabase_realtime add table events;
alter publication supabase_realtime add table messages;
alter publication supabase_realtime add table pay_log;
