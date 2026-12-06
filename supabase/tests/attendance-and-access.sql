-- Run after both migrations in a disposable database. All test rows are rolled back.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000001', 'harmun-owner@example.test'),
  ('00000000-0000-4000-8000-000000000002', 'harmun-manager@example.test'),
  ('00000000-0000-4000-8000-000000000003', 'harmun-unassigned@example.test'),
  ('00000000-0000-4000-8000-000000000004', 'harmun-admin@example.test');
insert into public.account_profiles (id, email)
select id, email from auth.users where email = 'harmun-owner@example.test';
insert into public.account_roles values ('00000000-0000-4000-8000-000000000001', 'owner');

insert into public.schools(name) values ('Test School');
insert into public.committees(name) values ('Test DISEC'), ('Test WHO');
insert into public.participants(id, name, school, committee, country, email, notes) values
  ('test-disec', 'Test Delegate A', 'Test School', 'Test DISEC', 'Lebanon', 'private@example.test', 'private notes'),
  ('test-who', 'Test Delegate B', 'Test School', 'Test WHO', 'Brazil', '', '');
insert into public.staff_members(id, name, role) values ('test-staff', 'Test Staff', 'Registration');

set local role anon;
do $$
begin
  if exists (select 1 from public.public_roll_call) then
    raise exception 'Anonymous access exposed identifiable roll call rows by default.';
  end if;
  if not exists (
    select 1 from public.public_roll_call_summary('day2')
    where day = 'day2' and not named_roll_call and present = 0 and absent = 2 and other = 0
  ) then
    raise exception 'The private default should still expose day-specific aggregate totals.';
  end if;
  begin
    update public.public_conference set publish_named_roll_call = true where id;
    raise exception 'An anonymous visitor unexpectedly changed publication settings.';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
update public.public_conference set publish_named_roll_call = true where id;

set local role anon;
do $$
begin
  if (select count(*) from public.public_roll_call where school = 'Test School') <> 4 then
    raise exception 'Expected the public projection to contain two delegates for each day.';
  end if;
  if exists (select 1 from public.public_roll_call where id::text in ('test-disec', 'test-who')) then
    raise exception 'The public projection must not expose private roster IDs.';
  end if;
  begin
    perform email, notes from public.participants;
    raise exception 'Anonymous access to private fields unexpectedly succeeded.';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.staff_roster;
    raise exception 'Anonymous access to staff unexpectedly succeeded.';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.set_participant_attendance(array['test-disec'], 'Present');
    raise exception 'Anonymous check-in unexpectedly succeeded.';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
update public.public_conference set publish_named_roll_call = false where id;
set local role authenticated;
do $$
begin
  if exists (select 1 from public.public_roll_call) then
    raise exception 'The public projection should hide named rows again after publication is disabled.';
  end if;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
select public.assign_account_role('00000000-0000-4000-8000-000000000002', 'harmun-manager@example.test',
  'session_manager', 'Test DISEC');
select public.assign_account_role('00000000-0000-4000-8000-000000000004', 'harmun-admin@example.test', 'admin');

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', true);
do $$
begin
  if exists (select 1 from public.participant_roster) or exists (select 1 from public.staff_roster) then
    raise exception 'Unassigned account can read a private roster.';
  end if;
  begin
    perform public.set_participant_attendance(array['test-disec'], 'Present');
    raise exception 'Unassigned account changed attendance.';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $$
declare first_check_in timestamptz;
begin
  if (select count(*) from public.participant_roster where id in ('test-disec', 'test-who')) <> 1
    or exists (select 1 from public.staff_roster) then
    raise exception 'Session manager roster visibility did not match the assignment.';
  end if;
  begin
    perform public.set_participant_attendance(array['test-disec', 'test-who'], 'Present');
    raise exception 'Mixed-committee update unexpectedly succeeded.';
  exception when insufficient_privilege then null;
  end;
  if (select status from public.participant_roster where id = 'test-disec') <> 'Absent' then
    raise exception 'Mixed-committee update did not roll back.';
  end if;
  begin
    perform public.set_participant_attendance(array['test-disec'], 'Absent', 'reset');
    raise exception 'Session manager reset unexpectedly succeeded.';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.switch_conference_day('day2');
    raise exception 'Session manager unexpectedly switched days.';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.participant_attendance set status = 'Present' where participant_id = 'test-disec';
    raise exception 'Direct update unexpectedly bypassed the attendance RPC.';
  exception when insufficient_privilege then null;
  end;

  perform public.set_participant_attendance(array['test-disec'], 'Present', 'check_in', 'day1');
  select checked_in_at into strict first_check_in from public.participant_roster where id = 'test-disec';
  perform public.set_participant_attendance(array['test-disec'], 'Restroom Break', 'status', 'day1');
  perform public.set_participant_attendance(array['test-disec'], 'Present', 'check_in', 'day1');
  if first_check_in is null or not exists (
    select 1 from public.participant_roster where id = 'test-disec' and checked_in_at = first_check_in
    and status = 'Restroom Break' and restroom_started_at is not null
  ) then
    raise exception 'Repeat check-in overwrote the first timestamp or the later restroom status.';
  end if;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000004', true);
do $$
begin
  perform public.set_staff_attendance(array['test-staff'], 'On Duty', 'check_in', 'day1');
  begin
    perform public.import_participants('[]');
    raise exception 'Admin without roster permission unexpectedly imported participants.';
  exception when insufficient_privilege then null;
  end;
  if exists (select 1 from public.audit_logs) then
    raise exception 'Admin without log permission can read audit logs.';
  end if;
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
do $$
declare first_check_in timestamptz;
begin
  select day1_checked_in_at into strict first_check_in from public.participant_roster where id = 'test-disec';
  perform public.switch_conference_day('day2', 'day1');
  if (select current_day from public.public_conference) <> 'day2' then
    raise exception 'The public board did not switch days.';
  end if;
  if (select status from public.participant_roster where id = 'test-disec') <> 'Absent'
    or (select status from public.staff_roster where id = 'test-staff') <> 'Off Duty' then
    raise exception 'Day 1 status leaked into Day 2.';
  end if;
  begin
    perform public.set_participant_attendance(array['test-disec'], 'Present', 'status', 'day1');
    raise exception 'A stale day update unexpectedly succeeded.';
  exception when serialization_failure then null;
  end;
  perform public.set_participant_attendance(array['test-disec'], 'Present', 'check_in', 'day2');
  perform public.set_participant_attendance(array['test-disec'], 'Absent', 'reset', 'day2');
  if not exists (
    select 1 from public.participant_roster where id = 'test-disec' and status = 'Absent' and not attended
    and checked_in_at is null and day1_checked_in_at = first_check_in
  ) then
    raise exception 'Reset did not clear Day 2 or affected Day 1.';
  end if;
  perform public.switch_conference_day('day1', 'day2');
  if not exists (select 1 from public.status_history where participant_id = 'test-disec' and day = 'day1'
    and reason = 'day_switch' and status = 'Restroom Break' and checked_in_at = first_check_in)
    or not exists (select 1 from public.status_history where staff_id = 'test-staff' and day = 'day1'
      and reason = 'day_switch' and status = 'On Duty') then
    raise exception 'Day switching failed to archive outgoing delegate or staff status.';
  end if;
  if (select status from public.participant_roster where id = 'test-disec') <> 'Restroom Break'
    or (select status from public.staff_roster where id = 'test-staff') <> 'On Duty' then
    raise exception 'Day switching failed to restore saved statuses.';
  end if;

  begin
    perform public.import_participants(
      '[{"id":"test-import","name":"Test Import","school":"Test New School","committee":"Test New Committee"},
        {"id":"invalid id","name":"Invalid","school":"Test New School","committee":"Test New Committee"}]',
      true);
    raise exception 'Invalid import unexpectedly succeeded.';
  exception when check_violation then null;
  end;
  if exists (select 1 from public.schools where name = 'Test New School')
    or exists (select 1 from public.participants where id = 'test-import') then
    raise exception 'Invalid import left partial data.';
  end if;

  perform public.revoke_account_role('00000000-0000-4000-8000-000000000002');
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $$
begin
  if exists (select 1 from public.participant_roster) or exists (select 1 from public.account_directory) then
    raise exception 'Revoked account retained workspace access.';
  end if;
end $$;

set constraints all immediate;
set local role anon;
do $$
begin
  if (select revision from public.public_roll_call_revision where id) <> 1 then
    raise exception 'Expected one public invalidation per transaction with roll-call changes.';
  end if;
  if exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'public_roll_call'
  ) then
    raise exception 'Identifiable attendance rows must not be published in Realtime.';
  end if;
end $$;

rollback;
