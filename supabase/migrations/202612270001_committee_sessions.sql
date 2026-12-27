begin;

-- Committee chair console sessions synced with HARMUN Tracker.
create table if not exists public.committee_sessions (
  committee text primary key references public.committees(name) on delete cascade,
  agenda text not null default '',
  roll_call_completed boolean not null default false,
  gsl_state jsonb not null default '{"speakerSeconds":60,"queue":[],"currentSpeakerId":null}'::jsonb
    check (jsonb_typeof(gsl_state) = 'object'),
  mod_state jsonb not null default '{"topic":"","totalSeconds":600,"speakerSeconds":60,"queue":[],"currentSpeakerId":null}'::jsonb
    check (jsonb_typeof(mod_state) = 'object'),
  unmod_state jsonb not null default '{"topic":"","totalSeconds":600}'::jsonb
    check (jsonb_typeof(unmod_state) = 'object'),
  single_speaker_state jsonb not null default '{"label":"Single Speaker","speakerId":null,"speakerSeconds":60}'::jsonb
    check (jsonb_typeof(single_speaker_state) = 'object'),
  voting_state jsonb not null default '{"title":"Draft Resolution","mode":"substantive","majorityRule":"simple","votes":{},"isOpen":false}'::jsonb
    check (jsonb_typeof(voting_state) = 'object'),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.committee_session_members (
  committee text not null references public.committees(name) on delete cascade,
  member_id text not null check (btrim(member_id) <> ''),
  participant_id text references public.participants(id) on delete set null,
  name text not null check (btrim(name) <> ''),
  country_code text,
  is_custom boolean not null default false,
  is_observer boolean not null default false,
  has_veto boolean not null default false,
  roll_call text not null default 'unmarked'
    check (roll_call in ('unmarked', 'present', 'present_and_voting', 'absent')),
  updated_at timestamptz not null default now(),
  primary key (committee, member_id)
);
create index if not exists committee_session_members_participant_idx
  on public.committee_session_members(participant_id);

create table if not exists public.committee_motions (
  id text primary key check (btrim(id) <> ''),
  committee text not null references public.committees(name) on delete cascade,
  type text not null check (type in (
    'moderated_caucus',
    'unmoderated_caucus',
    'extend_caucus',
    'set_speaker_time',
    'close_debate',
    'table_debate',
    'suspend_meeting',
    'adjourn_meeting',
    'custom'
  )),
  title text not null check (btrim(title) <> ''),
  proposer_id text not null default 'unknown',
  proposer_name text not null default 'Delegate',
  total_minutes integer check (total_minutes is null or total_minutes >= 1),
  speaker_seconds integer check (speaker_seconds is null or speaker_seconds >= 1),
  votes_for integer check (votes_for is null or votes_for >= 0),
  votes_against integer check (votes_against is null or votes_against >= 0),
  status text not null default 'pending' check (status in ('pending', 'passed', 'failed')),
  created_at timestamptz not null default now()
);
create index if not exists committee_motions_committee_idx
  on public.committee_motions(committee, created_at desc);

alter table public.committee_sessions enable row level security;
alter table public.committee_session_members enable row level security;
alter table public.committee_motions enable row level security;

-- Helper check: owner/admin can access all committees; session_manager only their assigned committee.
create or replace function tracker_private.can_access_committee(p_committee text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.account_roles ar
    where ar.account_id = (select auth.uid())
      and (
        ar.role in ('owner', 'admin')
        or (
          ar.role = 'session_manager'
          and exists (
            select 1
            from public.committee_assignments ca
            where ca.account_id = ar.account_id
              and ca.committee = p_committee
          )
        )
      )
  );
$$;

revoke all on function tracker_private.can_access_committee(text) from public;
grant execute on function tracker_private.can_access_committee(text) to authenticated;

-- RLS policies for committee_sessions
drop policy if exists committee_sessions_select on public.committee_sessions;
create policy committee_sessions_select on public.committee_sessions
  for select to authenticated
  using (tracker_private.can_access_committee(committee));

drop policy if exists committee_sessions_insert on public.committee_sessions;
create policy committee_sessions_insert on public.committee_sessions
  for insert to authenticated
  with check (tracker_private.can_access_committee(committee));

drop policy if exists committee_sessions_update on public.committee_sessions;
create policy committee_sessions_update on public.committee_sessions
  for update to authenticated
  using (tracker_private.can_access_committee(committee))
  with check (tracker_private.can_access_committee(committee));

drop policy if exists committee_sessions_delete on public.committee_sessions;
create policy committee_sessions_delete on public.committee_sessions
  for delete to authenticated
  using (tracker_private.can_access_committee(committee));

-- RLS policies for committee_session_members
drop policy if exists committee_session_members_select on public.committee_session_members;
create policy committee_session_members_select on public.committee_session_members
  for select to authenticated
  using (tracker_private.can_access_committee(committee));

drop policy if exists committee_session_members_insert on public.committee_session_members;
create policy committee_session_members_insert on public.committee_session_members
  for insert to authenticated
  with check (tracker_private.can_access_committee(committee));

drop policy if exists committee_session_members_update on public.committee_session_members;
create policy committee_session_members_update on public.committee_session_members
  for update to authenticated
  using (tracker_private.can_access_committee(committee))
  with check (tracker_private.can_access_committee(committee));

drop policy if exists committee_session_members_delete on public.committee_session_members;
create policy committee_session_members_delete on public.committee_session_members
  for delete to authenticated
  using (tracker_private.can_access_committee(committee));

-- RLS policies for committee_motions
drop policy if exists committee_motions_select on public.committee_motions;
create policy committee_motions_select on public.committee_motions
  for select to authenticated
  using (tracker_private.can_access_committee(committee));

drop policy if exists committee_motions_insert on public.committee_motions;
create policy committee_motions_insert on public.committee_motions
  for insert to authenticated
  with check (tracker_private.can_access_committee(committee));

drop policy if exists committee_motions_update on public.committee_motions;
create policy committee_motions_update on public.committee_motions
  for update to authenticated
  using (tracker_private.can_access_committee(committee))
  with check (tracker_private.can_access_committee(committee));

drop policy if exists committee_motions_delete on public.committee_motions;
create policy committee_motions_delete on public.committee_motions
  for delete to authenticated
  using (tracker_private.can_access_committee(committee));

-- Enable Realtime updates across devices.
do $$
begin
  alter publication supabase_realtime add table public.committee_sessions;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.committee_session_members;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.committee_motions;
exception when duplicate_object then null;
end $$;

commit;
