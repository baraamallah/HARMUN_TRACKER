-- Read-only inventory for the database owner. This reports counts and timestamp ranges,
-- without returning participant data or inferring when a record must be deleted.
begin transaction read only;

select 'Participant roster' as record_group, count(*) as record_count,
       min(created_at) as oldest_created_at, max(created_at) as newest_created_at
from public.participants
union all
select 'Staff roster', count(*), min(created_at), max(created_at)
from public.staff_members
union all
select 'Participant attendance', count(*), min(created_at), max(created_at)
from public.participant_attendance
union all
select 'Staff attendance', count(*), min(created_at), max(created_at)
from public.staff_attendance
union all
select 'Attendance status history', count(*), min(created_at), max(created_at)
from public.status_history
union all
select 'Audit logs', count(*), min(created_at), max(created_at)
from public.audit_logs;

commit;
