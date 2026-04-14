-- Run this in the Supabase SQL Editor

-- 1. Add picker_token column to registrations
alter table registrations add column if not exists picker_token uuid unique;

-- 2. Allow anon to read events (not sensitive, needed for event picker page)
create policy "anon_select_events" on events for select to anon using (true);

-- 3. Get registration by picker token (security definer bypasses RLS)
create or replace function get_registration_by_token(p_token uuid)
returns json as $$
  select row_to_json(r) from registrations r
  where r.picker_token = p_token and r.status = 'accepted';
$$ language sql security definer;

-- 4. Assign staff via picker token
create or replace function picker_assign(p_token uuid, p_event_id bigint)
returns void as $$
declare
  v_name text;
begin
  select fname || ' ' || lname into v_name
  from registrations where picker_token = p_token and status = 'accepted';
  if v_name is null then raise exception 'Invalid token'; end if;
  update events set assigned = array_append(assigned, v_name)
  where id = p_event_id and not (v_name = any(assigned));
end;
$$ language plpgsql security definer;

-- 5. Unassign staff via picker token (in case they change their mind)
create or replace function picker_unassign(p_token uuid, p_event_id bigint)
returns void as $$
declare
  v_name text;
begin
  select fname || ' ' || lname into v_name
  from registrations where picker_token = p_token and status = 'accepted';
  if v_name is null then raise exception 'Invalid token'; end if;
  update events set assigned = array_remove(assigned, v_name)
  where id = p_event_id;
end;
$$ language plpgsql security definer;
