begin;

-- Named publication requires a deliberate database-owner decision.
alter table public.public_conference add column publish_named_roll_call boolean not null default false;

drop policy public_roll_call_read on public.public_roll_call;
create policy public_roll_call_read on public.public_roll_call
  for select to anon, authenticated using (
    exists (select 1 from public.public_conference where id and publish_named_roll_call)
  );

create function public.public_roll_call_summary(p_day public.conference_day default null)
returns table (
  current_day public.conference_day,
  day public.conference_day,
  named_roll_call boolean,
  present bigint,
  absent bigint,
  other bigint
)
language sql stable security definer set search_path = ''
as $$
  select c.current_day, coalesce(p_day, c.current_day), c.publish_named_roll_call,
    count(*) filter (where r.status in ('Present', 'Present On Account')),
    count(*) filter (where r.status in ('Absent', 'Stepped Out')),
    count(*) filter (where r.status not in ('Present', 'Present On Account', 'Absent', 'Stepped Out'))
  from public.public_conference c
  left join public.public_roll_call r on r.day = coalesce(p_day, c.current_day)
  where c.id
  group by c.current_day, c.publish_named_roll_call
$$;
revoke all on function public.public_roll_call_summary(public.conference_day) from public, anon, authenticated;
grant execute on function public.public_roll_call_summary(public.conference_day) to anon, authenticated;

-- Subscribe to the singleton revision instead of streaming named rows or their delete keys.
alter publication supabase_realtime drop table public.public_roll_call;

create table public.public_roll_call_revision (
  id boolean primary key default true check (id),
  revision bigint not null default 0
);
insert into public.public_roll_call_revision default values;
alter table public.public_roll_call_revision enable row level security;
revoke all on public.public_roll_call_revision from public, anon, authenticated;
grant select on public.public_roll_call_revision to anon, authenticated;
create policy public_roll_call_revision_read on public.public_roll_call_revision
  for select to anon, authenticated using (true);
alter publication supabase_realtime add table public.public_roll_call_revision;

create function tracker_private.notify_public_roll_call() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if current_setting('harmun.public_roll_call_notified', true) is distinct from 'true' then
    -- Both deferred notifications acquire the workspace revision lock first.
    perform 1 from public.workspace_revision where id for update;
    update public.public_roll_call_revision set revision = revision + 1 where id;
    perform set_config('harmun.public_roll_call_notified', 'true', true);
  end if;
  return null;
end
$$;
revoke all on function tracker_private.notify_public_roll_call() from public, anon, authenticated;

create constraint trigger notify_public_roll_call
  after insert or update or delete on public.public_roll_call
  deferrable initially deferred
  for each row execute function tracker_private.notify_public_roll_call();

commit;
