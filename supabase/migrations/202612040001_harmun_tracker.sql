begin;

create schema tracker_private;
revoke all on schema tracker_private from public;
grant usage on schema tracker_private to authenticated;

create type public.conference_day as enum ('day1', 'day2');
create type public.participant_status as enum (
  'Present', 'Absent', 'Present On Account', 'In Break', 'Restroom Break', 'Technical Issue', 'Stepped Out'
);
create type public.staff_status as enum ('On Duty', 'Off Duty', 'On Break', 'Away');
create type public.account_role as enum ('owner', 'admin', 'session_manager');

create table public.schools (
  name text primary key check (name = btrim(name) and name <> ''),
  created_at timestamptz not null default now()
);
create table public.committees (like public.schools including all);
create table public.staff_teams (like public.schools including all);

create table public.conference_settings (
  id boolean primary key default true check (id),
  current_day public.conference_day not null default 'day1',
  default_participant_status public.participant_status not null default 'Absent',
  default_staff_status public.staff_status not null default 'Off Duty',
  restroom_alert_minutes integer not null default 10 check (restroom_alert_minutes between 1 and 120),
  updated_at timestamptz not null default now()
);
insert into public.conference_settings default values;

create table public.account_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.account_roles (
  account_id uuid primary key references public.account_profiles(id) on delete cascade,
  role public.account_role not null,
  permissions jsonb not null default '{}' check (jsonb_typeof(permissions) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.committee_assignments (
  account_id uuid primary key references public.account_roles(account_id) on delete cascade,
  committee text not null references public.committees(name),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index committee_assignments_committee_idx on public.committee_assignments(committee);

create table public.notification_preferences (
  account_id uuid primary key references public.account_profiles(id) on delete cascade,
  restroom_alerts boolean not null default true,
  system_notifications boolean not null default true,
  user_activity_alerts boolean not null default false,
  error_notifications boolean not null default true,
  security_alerts boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.participants (
  id text primary key default gen_random_uuid()::text check (id ~ '^[A-Za-z0-9_-]{1,100}$'),
  public_id uuid unique not null default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  school text not null references public.schools(name),
  committee text not null references public.committees(name),
  country text not null default '',
  class_grade text not null default '',
  email text not null default '',
  phone text not null default '',
  notes text not null default '',
  additional_details text not null default '',
  image_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index participants_school_idx on public.participants(school);
create index participants_committee_idx on public.participants(committee);
create index participants_name_idx on public.participants(name, id);

create table public.staff_members (
  id text primary key default gen_random_uuid()::text check (id ~ '^[A-Za-z0-9_-]{1,100}$'),
  name text not null check (btrim(name) <> ''),
  role text not null check (btrim(role) <> ''),
  department text not null default '',
  team text references public.staff_teams(name),
  email text not null default '',
  phone text not null default '',
  contact_info text not null default '',
  notes text not null default '',
  image_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index staff_members_team_idx on public.staff_members(team);
create index staff_members_name_idx on public.staff_members(name, id);

create table public.participant_attendance (
  participant_id text not null references public.participants(id) on delete cascade,
  day public.conference_day not null,
  status public.participant_status not null,
  attended boolean not null default false,
  checked_in_at timestamptz,
  restroom_started_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (participant_id, day),
  check (checked_in_at is null or attended),
  check (restroom_started_at is null or status = 'Restroom Break')
);
create index participant_attendance_day_status_idx on public.participant_attendance(day, status);
create table public.staff_attendance (
  staff_id text not null references public.staff_members(id) on delete cascade,
  day public.conference_day not null,
  status public.staff_status not null,
  checked_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (staff_id, day)
);
create index staff_attendance_day_status_idx on public.staff_attendance(day, status);

create table public.status_history (
  id bigint generated always as identity primary key,
  participant_id text references public.participants(id) on delete set null,
  staff_id text references public.staff_members(id) on delete set null,
  roster_id text not null,
  roster_type text not null check (roster_type in ('participant', 'staff')),
  day public.conference_day not null,
  old_status text,
  status text not null,
  reason text not null check (reason in ('status', 'check_in', 'reset', 'day_switch')),
  checked_in_at timestamptz,
  attended boolean,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (
    (roster_type = 'participant' and staff_id is null and status in ('Present', 'Absent', 'Present On Account', 'In Break', 'Restroom Break', 'Technical Issue', 'Stepped Out'))
    or (roster_type = 'staff' and participant_id is null and status in ('On Duty', 'Off Duty', 'On Break', 'Away'))
  )
);
create index status_history_participant_idx on public.status_history(participant_id, day, created_at desc);
create index status_history_staff_idx on public.status_history(staff_id, day, created_at desc);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  level text not null default 'info' check (level in ('debug', 'info', 'warning', 'error')),
  category text not null check (category in ('authentication', 'data_change', 'user_action', 'system_event', 'error', 'security')),
  message text not null,
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  actor_role public.account_role,
  action text not null,
  resource_type text,
  resource_id text,
  details jsonb
);
create index audit_logs_created_idx on public.audit_logs(created_at desc, id desc);
create index audit_logs_actor_idx on public.audit_logs(actor_id, created_at desc);

-- Anonymous readers can read only this roster projection and the active day.
create table public.public_roll_call (
  id uuid not null references public.participants(public_id) on delete cascade,
  day public.conference_day not null,
  name text not null,
  school text not null,
  committee text not null,
  country text not null,
  status public.participant_status not null,
  primary key (id, day)
);
create index public_roll_call_day_idx on public.public_roll_call(day, name, id);
create table public.public_conference (
  id boolean primary key default true check (id),
  current_day public.conference_day not null
);
insert into public.public_conference values (true, 'day1');

create function tracker_private.current_role() returns public.account_role
language sql stable security definer set search_path = ''
as $$ select role from public.account_roles where account_id = auth.uid() $$;

create function tracker_private.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(tracker_private.current_role() in ('owner', 'admin'), false) $$;

create function tracker_private.is_owner() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(tracker_private.current_role() = 'owner', false) $$;

create function tracker_private.has_permission(p_permission text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select role = 'owner' or (role = 'admin' and permissions @> jsonb_build_object(p_permission, true))
    from public.account_roles where account_id = auth.uid()
  ), false)
$$;

create function tracker_private.can_access_committee(p_committee text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select tracker_private.is_admin() or exists (
    select 1 from public.committee_assignments a join public.account_roles r using (account_id)
    where a.account_id = auth.uid() and a.committee = p_committee and r.role = 'session_manager'
  )
$$;

create function tracker_private.can_access_participant(p_id text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.participants where id = p_id and tracker_private.can_access_committee(committee))
$$;

do $$
declare relation text;
begin
  foreach relation in array array[
    'schools', 'committees', 'staff_teams', 'conference_settings', 'account_profiles', 'account_roles',
    'committee_assignments', 'notification_preferences', 'participants', 'staff_members',
    'participant_attendance', 'staff_attendance', 'status_history', 'audit_logs', 'public_roll_call', 'public_conference'
  ] loop
    execute format('alter table public.%I enable row level security', relation);
    execute format('revoke all on public.%I from public, anon, authenticated', relation);
    execute format('grant select on public.%I to authenticated', relation);
  end loop;
end $$;

grant select on public.public_roll_call, public.public_conference to anon;
create policy public_roll_call_read on public.public_roll_call for select to anon, authenticated using (true);
create policy public_conference_read on public.public_conference for select to anon, authenticated using (true);
create policy schools_read on public.schools for select to authenticated using (tracker_private.is_admin());
create policy committees_read on public.committees for select to authenticated using (tracker_private.can_access_committee(name));
create policy staff_teams_read on public.staff_teams for select to authenticated using (tracker_private.is_admin());
create policy settings_read on public.conference_settings for select to authenticated using (tracker_private.current_role() is not null);
create policy profiles_read on public.account_profiles for select to authenticated using (id = auth.uid() or tracker_private.is_owner());
create policy roles_read on public.account_roles for select to authenticated using (account_id = auth.uid() or tracker_private.is_owner());
create policy assignments_read on public.committee_assignments for select to authenticated using (account_id = auth.uid() or tracker_private.is_owner());
create policy preferences_read on public.notification_preferences for select to authenticated using (account_id = auth.uid());
create policy participants_read on public.participants for select to authenticated using (tracker_private.can_access_committee(committee));
create policy staff_read on public.staff_members for select to authenticated using (tracker_private.is_admin());
create policy participant_attendance_read on public.participant_attendance for select to authenticated using (tracker_private.can_access_participant(participant_id));
create policy staff_attendance_read on public.staff_attendance for select to authenticated using (tracker_private.is_admin());
create policy history_read on public.status_history for select to authenticated using (tracker_private.is_admin());
create policy audit_read on public.audit_logs for select to authenticated using (tracker_private.has_permission('canAccessLogs'));

grant insert (id, name, school, committee, country, class_grade, email, phone, notes, additional_details, image_url),
  update (name, school, committee, country, class_grade, email, phone, notes, additional_details, image_url)
  on public.participants to authenticated;
create policy participants_insert on public.participants for insert to authenticated with check (tracker_private.has_permission('canEditParticipants'));
create policy participants_update on public.participants for update to authenticated using (tracker_private.has_permission('canEditParticipants'));
grant insert (id, name, role, department, team, email, phone, contact_info, notes, image_url),
  update (name, role, department, team, email, phone, contact_info, notes, image_url)
  on public.staff_members to authenticated;
create policy staff_insert on public.staff_members for insert to authenticated with check (tracker_private.has_permission('canCreateStaff'));
create policy staff_update on public.staff_members for update to authenticated using (tracker_private.has_permission('canEditStaff'));
grant update (display_name, image_url) on public.account_profiles to authenticated;
create policy profiles_update on public.account_profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
grant insert, update on public.notification_preferences to authenticated;
create policy preferences_insert on public.notification_preferences for insert to authenticated with check (account_id = auth.uid());
create policy preferences_update on public.notification_preferences for update to authenticated using (account_id = auth.uid()) with check (account_id = auth.uid());

create view public.participant_roster with (security_invoker = true) as
select p.id, p.name, p.school, p.committee, p.country, p.class_grade, p.email, p.phone, p.notes, p.additional_details,
       p.image_url, p.created_at, greatest(p.updated_at, active.updated_at) as updated_at,
       active.status, active.attended, active.day, active.checked_in_at, active.restroom_started_at,
       first_day.attended as day1_attended, second_day.attended as day2_attended,
       first_day.checked_in_at as day1_checked_in_at, second_day.checked_in_at as day2_checked_in_at
from public.participants p
cross join public.conference_settings c
join public.participant_attendance active on active.participant_id = p.id and active.day = c.current_day
join public.participant_attendance first_day on first_day.participant_id = p.id and first_day.day = 'day1'
join public.participant_attendance second_day on second_day.participant_id = p.id and second_day.day = 'day2';

create view public.staff_roster with (security_invoker = true) as
select s.*, a.status, a.day, a.checked_in_at, a.updated_at as status_updated_at
from public.staff_members s
cross join public.conference_settings c
join public.staff_attendance a on a.staff_id = s.id and a.day = c.current_day;

create view public.account_directory with (security_invoker = true) as
select p.*, r.role, r.permissions, a.committee, n.restroom_alerts, n.system_notifications,
       n.user_activity_alerts, n.error_notifications, n.security_alerts
from public.account_profiles p
join public.account_roles r on r.account_id = p.id
left join public.committee_assignments a on a.account_id = p.id
left join public.notification_preferences n on n.account_id = p.id;

revoke all on public.participant_roster, public.staff_roster, public.account_directory from public, anon, authenticated;
grant select on public.participant_roster, public.staff_roster, public.account_directory to authenticated;

create function tracker_private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end
$$;

do $$
declare relation text;
begin
  foreach relation in array array[
    'participants', 'staff_members', 'conference_settings', 'account_profiles', 'account_roles',
    'committee_assignments', 'notification_preferences', 'participant_attendance', 'staff_attendance'
  ] loop
    execute format('create trigger touch_updated_at before update on public.%I for each row execute function tracker_private.touch_updated_at()', relation);
  end loop;
end $$;

create function tracker_private.write_audit(
  p_category text, p_action text, p_type text, p_id text, p_details jsonb default null
) returns void language sql security definer set search_path = '' as $$
  insert into public.audit_logs (category, action, resource_type, resource_id, details, message, actor_id, actor_email, actor_role)
  values (p_category, p_action, p_type, p_id, p_details, replace(p_action, '_', ' '),
    auth.uid(), (select email from auth.users where id = auth.uid()), tracker_private.current_role())
$$;

create function tracker_private.audit_roster() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform tracker_private.write_audit('data_change', lower(tg_op), tg_table_name,
    case when tg_op = 'DELETE' then old.id else new.id end);
  return null;
end
$$;
create trigger audit_participants after insert or update or delete on public.participants for each row execute function tracker_private.audit_roster();
create trigger audit_staff after insert or update or delete on public.staff_members for each row execute function tracker_private.audit_roster();

create function tracker_private.initialize_attendance() returns trigger
language plpgsql security definer set search_path = '' as $$
declare settings public.conference_settings;
begin
  select * into strict settings from public.conference_settings where id for share;
  if tg_table_name = 'participants' then
    insert into public.participant_attendance(participant_id, day, status)
      select new.id, day, case when day = settings.current_day then settings.default_participant_status else 'Absent' end
      from unnest(enum_range(null::public.conference_day)) as day;
  else
    insert into public.staff_attendance(staff_id, day, status)
      select new.id, day, case when day = settings.current_day then settings.default_staff_status else 'Off Duty' end
      from unnest(enum_range(null::public.conference_day)) as day;
  end if;
  return null;
end
$$;
create trigger initialize_participant_attendance after insert on public.participants
for each row execute function tracker_private.initialize_attendance();
create trigger initialize_staff_attendance after insert on public.staff_members
for each row execute function tracker_private.initialize_attendance();

create function tracker_private.publish_roll_call() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'participant_attendance' then
    insert into public.public_roll_call(id, day, name, school, committee, country, status)
      select p.public_id, new.day, p.name, p.school, p.committee, p.country, new.status
      from public.participants p where p.id = new.participant_id
    on conflict (id, day) do update set status = excluded.status
      where public_roll_call.status is distinct from excluded.status;
  else
    update public.public_roll_call set name = new.name, school = new.school, committee = new.committee, country = new.country
      where id = new.public_id;
  end if;
  return null;
end
$$;
create trigger publish_attendance after insert or update of status on public.participant_attendance
for each row execute function tracker_private.publish_roll_call();
create trigger publish_delegate after update of name, school, committee, country on public.participants
for each row when ((old.name, old.school, old.committee, old.country) is distinct from (new.name, new.school, new.committee, new.country))
execute function tracker_private.publish_roll_call();

create function public.set_participant_attendance(
  p_ids text[], p_status public.participant_status, p_operation text default 'status',
  p_expected_day public.conference_day default null
) returns integer language plpgsql security definer set search_path = '' as $$
declare
  active_day public.conference_day;
  person public.participants;
  previous public.participant_attendance;
  changed public.participant_attendance;
  found_count integer := 0;
  expected_count integer;
  new_status public.participant_status := p_status;
begin
  -- Role changes and revocations take an exclusive lock on this same row.
  perform 1 from public.account_roles where account_id = auth.uid() for share;
  if tracker_private.current_role() is null or (p_operation = 'reset' and not tracker_private.is_admin()) then
    raise exception 'This account cannot perform that attendance operation.' using errcode = '42501';
  end if;
  if p_operation is null or p_operation not in ('status', 'check_in', 'reset') or
      (p_operation = 'status' and p_status is null) then
    raise exception 'Invalid attendance operation.' using errcode = '22023';
  end if;
  select count(distinct id) into expected_count from unnest(p_ids) as id;
  if expected_count = 0 or array_position(p_ids, null) is not null then
    raise exception 'Select at least one roster entry.' using errcode = '22023';
  end if;

  -- Attendance writers share this lock. Switching days takes it exclusively.
  select current_day into strict active_day from public.conference_settings where id for share;
  if p_expected_day is not null and p_expected_day <> active_day then
    raise exception 'The conference day changed. Refresh and try again.' using errcode = '40001';
  end if;
  if p_operation = 'check_in' then new_status := 'Present'; end if;
  if p_operation = 'reset' then new_status := 'Absent'; end if;

  -- Acquire per-person locks in stable order for overlapping bulk actions.
  for person in select * from public.participants where id = any(p_ids) order by id for share loop
    if not tracker_private.can_access_committee(person.committee) then
      raise exception 'You cannot record attendance for this committee.' using errcode = '42501';
    end if;
    found_count := found_count + 1;
    select * into strict previous from public.participant_attendance
      where participant_id = person.id and day = active_day for update;
    if p_operation = 'check_in' and previous.checked_in_at is not null then continue; end if;
    update public.participant_attendance
      set status = new_status,
          checked_in_at = case p_operation when 'reset' then null
            when 'check_in' then clock_timestamp() else previous.checked_in_at end,
          attended = case when p_operation = 'reset' then false
            else previous.attended or new_status not in ('Absent', 'Stepped Out') end,
          restroom_started_at = case when new_status = 'Restroom Break'
            then coalesce(previous.restroom_started_at, clock_timestamp()) else null end
      where participant_id = person.id and day = active_day returning * into changed;
    if (previous.status, previous.checked_in_at, previous.attended, previous.restroom_started_at)
      is distinct from (changed.status, changed.checked_in_at, changed.attended, changed.restroom_started_at) then
      insert into public.status_history(participant_id, roster_id, roster_type, day, old_status, status, reason, checked_in_at, attended, actor_id)
      values (person.id, person.id, 'participant', active_day, previous.status::text, changed.status::text, p_operation,
        changed.checked_in_at, changed.attended, auth.uid());
      perform tracker_private.write_audit('data_change', p_operation, 'participant', person.id, jsonb_build_object('day', active_day, 'status', changed.status));
    end if;
  end loop;
  if found_count <> expected_count then raise exception 'A roster entry is unavailable.' using errcode = 'P0002'; end if;
  return found_count;
end
$$;

create function public.set_staff_attendance(
  p_ids text[], p_status public.staff_status, p_operation text default 'status',
  p_expected_day public.conference_day default null
) returns integer language plpgsql security definer set search_path = '' as $$
declare
  active_day public.conference_day;
  person public.staff_members;
  previous public.staff_attendance;
  changed public.staff_attendance;
  found_count integer := 0;
  expected_count integer;
  new_status public.staff_status := p_status;
begin
  perform 1 from public.account_roles where account_id = auth.uid() for share;
  if not tracker_private.is_admin() then
    raise exception 'Staff attendance requires an administrator.' using errcode = '42501';
  end if;
  if p_operation is null or p_operation not in ('status', 'check_in', 'reset') or
      (p_operation = 'status' and p_status is null) then
    raise exception 'Invalid attendance operation.' using errcode = '22023';
  end if;
  select count(distinct id) into expected_count from unnest(p_ids) as id;
  if expected_count = 0 or array_position(p_ids, null) is not null then
    raise exception 'Select at least one roster entry.' using errcode = '22023';
  end if;

  -- Attendance writers share this lock. Switching days takes it exclusively.
  select current_day into strict active_day from public.conference_settings where id for share;
  if p_expected_day is not null and p_expected_day <> active_day then
    raise exception 'The conference day changed. Refresh and try again.' using errcode = '40001';
  end if;
  if p_operation = 'check_in' then new_status := 'On Duty'; end if;
  if p_operation = 'reset' then new_status := 'Off Duty'; end if;

  -- Acquire per-person locks in stable order for overlapping bulk actions.
  for person in select * from public.staff_members where id = any(p_ids) order by id for share loop
    found_count := found_count + 1;
    select * into strict previous from public.staff_attendance
      where staff_id = person.id and day = active_day for update;
    if p_operation = 'check_in' and previous.checked_in_at is not null then continue; end if;
    update public.staff_attendance
      set status = new_status,
          checked_in_at = case p_operation when 'reset' then null
            when 'check_in' then clock_timestamp() else previous.checked_in_at end
      where staff_id = person.id and day = active_day returning * into changed;
    if (previous.status, previous.checked_in_at)
      is distinct from (changed.status, changed.checked_in_at) then
      insert into public.status_history(staff_id, roster_id, roster_type, day, old_status, status, reason, checked_in_at, actor_id)
      values (person.id, person.id, 'staff', active_day, previous.status::text, changed.status::text, p_operation,
        changed.checked_in_at, auth.uid());
      perform tracker_private.write_audit('data_change', p_operation, 'staff', person.id, jsonb_build_object('day', active_day, 'status', changed.status));
    end if;
  end loop;
  if found_count <> expected_count then raise exception 'A roster entry is unavailable.' using errcode = 'P0002'; end if;
  return found_count;
end
$$;

create function public.switch_conference_day(p_day public.conference_day, p_expected_day public.conference_day default null)
returns void language plpgsql security definer set search_path = '' as $$
declare outgoing public.conference_day;
begin
  if not tracker_private.is_owner() then raise exception 'Only owners can switch the day.' using errcode = '42501'; end if;
  select current_day into strict outgoing from public.conference_settings where id for update;
  if p_day = outgoing then return; end if;
  if p_expected_day is not null and outgoing <> p_expected_day then
    raise exception 'The conference day already changed. Open settings again before switching.' using errcode = '40001';
  end if;
  insert into public.status_history(participant_id, roster_id, roster_type, day, old_status, status, reason, checked_in_at, attended, actor_id)
    select participant_id, participant_id, 'participant', day, status::text, status::text, 'day_switch', checked_in_at, attended, auth.uid()
    from public.participant_attendance where day = outgoing;
  insert into public.status_history(staff_id, roster_id, roster_type, day, old_status, status, reason, checked_in_at, actor_id)
    select staff_id, staff_id, 'staff', day, status::text, status::text, 'day_switch', checked_in_at, auth.uid()
    from public.staff_attendance where day = outgoing;
  update public.conference_settings set current_day = p_day where id;
  update public.public_conference set current_day = p_day where id;
  perform tracker_private.write_audit('system_event', 'switch_conference_day', 'conference', null,
    jsonb_build_object('from', outgoing, 'to', p_day));
end
$$;

create function public.update_conference_settings(
  p_participant_status public.participant_status default null,
  p_staff_status public.staff_status default null,
  p_restroom_minutes integer default null
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not tracker_private.is_owner() then raise exception 'Only owners can edit settings.' using errcode = '42501'; end if;
  update public.conference_settings set
    default_participant_status = coalesce(p_participant_status, default_participant_status),
    default_staff_status = coalesce(p_staff_status, default_staff_status),
    restroom_alert_minutes = coalesce(p_restroom_minutes, restroom_alert_minutes)
  where id;
  perform tracker_private.write_audit('system_event', 'update_settings', 'conference', null,
    jsonb_strip_nulls(jsonb_build_object('participant_status', p_participant_status, 'staff_status', p_staff_status, 'restroom_minutes', p_restroom_minutes)));
end
$$;

create function public.assign_account_role(
  p_account_id uuid, p_email text, p_role public.account_role, p_committee text default null,
  p_display_name text default null, p_permissions jsonb default '{}'
) returns void language plpgsql security definer set search_path = '' as $$
declare actual_email text;
begin
  if not tracker_private.is_owner() then raise exception 'Only owners can assign roles.' using errcode = '42501'; end if;
  if p_role is null or p_role = 'owner' or p_account_id = auth.uid() or exists (
    select 1 from public.account_roles where account_id = p_account_id and role = 'owner'
  ) then
    raise exception 'Owner roles are managed during database setup.' using errcode = '42501';
  end if;
  select email into actual_email from auth.users where id = p_account_id for key share;
  if actual_email is null or p_email is null or lower(actual_email) <> lower(btrim(p_email)) then
    raise exception 'No Supabase account matches that user ID and email.' using errcode = 'P0002';
  end if;
  if (p_role = 'session_manager') <> (p_committee is not null) then
    raise exception 'Session managers require a committee assignment.' using errcode = '22023';
  end if;
  insert into public.account_profiles(id, email, display_name)
  values (p_account_id, actual_email, nullif(btrim(p_display_name), ''))
  on conflict (id) do update set email = excluded.email, display_name = coalesce(excluded.display_name, account_profiles.display_name);
  insert into public.account_roles(account_id, role, permissions)
  values (p_account_id, p_role, coalesce(p_permissions, '{}'))
  on conflict (account_id) do update set role = excluded.role, permissions = excluded.permissions;
  if p_committee is not null then
    insert into public.committee_assignments(account_id, committee) values (p_account_id, p_committee)
    on conflict (account_id) do update set committee = excluded.committee;
  else
    delete from public.committee_assignments where account_id = p_account_id;
  end if;
  perform tracker_private.write_audit('security', 'assign_role', 'account', p_account_id::text,
    jsonb_build_object('role', p_role, 'committee', p_committee, 'permissions', p_permissions));
end
$$;

create function public.revoke_account_role(p_account_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not tracker_private.is_owner() then raise exception 'Only owners can revoke roles.' using errcode = '42501'; end if;
  delete from public.account_roles where account_id = p_account_id and role <> 'owner';
  if not found then raise exception 'No revocable role found.' using errcode = 'P0002'; end if;
  perform tracker_private.write_audit('security', 'revoke_role', 'account', p_account_id::text);
end
$$;

create function public.change_directory(p_directory text, p_name text, p_delete boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_directory is null or p_directory not in ('schools', 'committees', 'staff_teams') or p_name is null or btrim(p_name) = '' then
    raise exception 'Provide a valid directory and name.' using errcode = '22023';
  end if;
  if not tracker_private.is_owner() then raise exception 'Only owners can change directories.' using errcode = '42501'; end if;
  if p_delete then
    execute format('delete from public.%I where name = $1', p_directory) using btrim(p_name);
  else
    execute format('insert into public.%I(name) values ($1) on conflict do nothing', p_directory) using btrim(p_name);
  end if;
  perform tracker_private.write_audit('data_change', case when p_delete then 'remove_directory_entry' else 'add_directory_entry' end,
    p_directory, btrim(p_name));
end
$$;

-- Directory additions and roster inserts commit as one import.
create function public.import_participants(p_rows jsonb, p_add_directories boolean default false)
returns integer language plpgsql security definer set search_path = '' as $$
declare inserted_count integer;
begin
  if not tracker_private.has_permission('canEditParticipants') then
    raise exception 'Participant import requires roster editing permission.' using errcode = '42501';
  end if;
  perform 1 from public.conference_settings where id for share;
  if p_add_directories then
    insert into public.schools(name) select distinct r.school
      from jsonb_to_recordset(p_rows) as r(school text) order by r.school on conflict do nothing;
    insert into public.committees(name) select distinct r.committee
      from jsonb_to_recordset(p_rows) as r(committee text) order by r.committee on conflict do nothing;
  end if;
  insert into public.participants(id, name, school, committee, country, class_grade, email, phone, notes, additional_details, image_url)
    select id, name, school, committee, coalesce(country, ''), coalesce(class_grade, ''), coalesce(email, ''),
     coalesce(phone, ''), coalesce(notes, ''), coalesce(additional_details, ''), coalesce(image_url, '')
    from jsonb_to_recordset(p_rows) as r(id text, name text, school text, committee text, country text,
      class_grade text, email text, phone text, notes text, additional_details text, image_url text)
    order by id on conflict (id) do nothing;
  get diagnostics inserted_count = row_count;
  perform tracker_private.write_audit('data_change', 'import_participants', 'participants', null, jsonb_build_object('inserted', inserted_count));
  return inserted_count;
end
$$;

create function public.import_staff(p_rows jsonb, p_add_directories boolean default false)
returns integer language plpgsql security definer set search_path = '' as $$
declare inserted_count integer;
begin
  if not tracker_private.has_permission('canCreateStaff') then
    raise exception 'Staff import requires staff creation permission.' using errcode = '42501';
  end if;
  perform 1 from public.conference_settings where id for share;
  if p_add_directories then
    insert into public.staff_teams(name) select distinct r.team
      from jsonb_to_recordset(p_rows) as r(team text) where nullif(r.team, '') is not null order by r.team on conflict do nothing;
  end if;
  insert into public.staff_members(id, name, role, department, team, email, phone, contact_info, notes, image_url)
    select id, name, role, coalesce(department, ''), nullif(team, ''), coalesce(email, ''), coalesce(phone, ''),
      coalesce(contact_info, ''), coalesce(notes, ''), coalesce(image_url, '')
    from jsonb_to_recordset(p_rows) as r(id text, name text, role text, department text, team text,
      email text, phone text, contact_info text, notes text, image_url text)
    order by id on conflict (id) do nothing;
  get diagnostics inserted_count = row_count;
  perform tracker_private.write_audit('data_change', 'import_staff', 'staff_members', null, jsonb_build_object('inserted', inserted_count));
  return inserted_count;
end
$$;

create function public.delete_roster_entries(p_roster text, p_ids text[])
returns integer language plpgsql security definer set search_path = '' as $$
declare
  removed integer;
  expected integer;
begin
  if p_roster is null or p_roster not in ('participants', 'staff_members') then
    raise exception 'Invalid roster.' using errcode = '22023';
  end if;
  if not tracker_private.has_permission(case p_roster when 'participants' then 'canDeleteParticipants' else 'canDeleteStaff' end) then
    raise exception 'You cannot delete entries from this roster.' using errcode = '42501';
  end if;
  select count(distinct id) into expected from unnest(p_ids) as id;
  if expected = 0 or array_position(p_ids, null) is not null then
    raise exception 'Select at least one roster entry.' using errcode = '22023';
  end if;
  perform 1 from public.conference_settings where id for share;
  execute format('select id from public.%I where id = any($1) order by id for update', p_roster) using p_ids;
  execute format('delete from public.%I where id = any($1)', p_roster) using p_ids;
  get diagnostics removed = row_count;
  if removed <> expected then raise exception 'A roster entry has already been removed.' using errcode = 'P0002'; end if;
  return removed;
end
$$;

create function public.record_activity(p_action text, p_resource_type text default null, p_resource_id text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if tracker_private.current_role() is null then raise exception 'An assigned role is required.' using errcode = '42501'; end if;
  if p_action is null or p_action not in ('login', 'logout', 'export_system_logs', 'dismiss_restroom_alert', 'dismiss_system_notification', 'clear_all_restroom_alerts', 'clear_all_system_notifications') then
    raise exception 'Unknown activity.' using errcode = '22023';
  end if;
  perform tracker_private.write_audit(case when p_action in ('login', 'logout') then 'authentication' else 'user_action' end,
    p_action, left(p_resource_type, 100), left(p_resource_id, 200));
end
$$;

create function public.clear_audit_logs(p_before timestamptz)
returns integer language plpgsql security definer set search_path = '' as $$
declare removed integer;
begin
  if not tracker_private.is_owner() then raise exception 'Only owners can clear audit logs.' using errcode = '42501'; end if;
  delete from public.audit_logs where created_at < p_before;
  get diagnostics removed = row_count;
  perform tracker_private.write_audit('security', 'clear_audit_logs', 'audit_logs', null,
    jsonb_build_object('before', p_before, 'removed', removed));
  return removed;
end
$$;

revoke execute on all functions in schema tracker_private from public, anon, authenticated;
grant execute on function tracker_private.current_role(), tracker_private.is_admin(), tracker_private.is_owner(),
  tracker_private.has_permission(text), tracker_private.can_access_committee(text), tracker_private.can_access_participant(text) to authenticated;

do $$
declare signature regprocedure;
begin
  for signature in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in (
      'set_participant_attendance', 'set_staff_attendance', 'switch_conference_day', 'update_conference_settings',
      'assign_account_role', 'revoke_account_role', 'change_directory', 'import_participants', 'import_staff',
      'record_activity', 'clear_audit_logs', 'delete_roster_entries'
    )
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', signature);
    execute format('grant execute on function %s to authenticated', signature);
  end loop;
end $$;

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end $$;
-- Realtime emits a data-free invalidation for authenticated workspace clients.
-- This keeps roster IDs and account IDs out of Realtime delete payloads.
create table public.workspace_revision (
  id boolean primary key default true check (id),
  revision bigint not null default 0
);
insert into public.workspace_revision default values;
alter table public.workspace_revision enable row level security;
revoke all on public.workspace_revision from public, anon, authenticated;
grant select on public.workspace_revision to authenticated;
create policy workspace_revision_read on public.workspace_revision for select to authenticated using (auth.uid() is not null);

create function tracker_private.notify_workspace() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if current_setting('harmun.workspace_notified', true) is distinct from 'true' then
    update public.workspace_revision set revision = revision + 1 where id;
    perform set_config('harmun.workspace_notified', 'true', true);
  end if;
  return null;
end
$$;
revoke execute on function tracker_private.notify_workspace() from public, anon, authenticated;

do $$
declare relation text;
begin
  foreach relation in array array[
    'schools', 'committees', 'staff_teams', 'participants', 'participant_attendance', 'staff_members',
    'staff_attendance', 'conference_settings', 'account_profiles', 'account_roles',
    'committee_assignments', 'notification_preferences'
  ] loop
    execute format(
      'create constraint trigger notify_workspace after insert or update or delete on public.%I deferrable initially deferred for each row execute function tracker_private.notify_workspace()',
      relation
    );
  end loop;
end $$;

alter publication supabase_realtime add table public.public_roll_call, public.public_conference, public.workspace_revision;

commit;
