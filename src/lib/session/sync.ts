import { getSupabase, requireData } from '@/lib/supabase';
import type { AttendanceStatus, ConferenceDay, Participant } from '@/types';
import { findCountryByName } from './countries';
import type {
  CommitteeMember,
  MunSessionState,
  RollCallStatus,
  SessionMotion,
} from './types';

interface SessionRow {
  committee: string;
  agenda: string;
  roll_call_completed: boolean;
  gsl_state: MunSessionState['gsl'];
  mod_state: MunSessionState['mod'];
  unmod_state: MunSessionState['unmod'];
  single_speaker_state: MunSessionState['singleSpeaker'];
  voting_state: MunSessionState['voting'];
  updated_at: string;
}

interface SessionMemberRow {
  committee: string;
  member_id: string;
  participant_id: string | null;
  name: string;
  country_code: string | null;
  is_custom: boolean;
  is_observer: boolean;
  has_veto: boolean;
  roll_call: RollCallStatus;
}

interface MotionRow {
  id: string;
  committee: string;
  type: SessionMotion['type'];
  title: string;
  proposer_id: string;
  proposer_name: string;
  total_minutes: number | null;
  speaker_seconds: number | null;
  votes_for: number | null;
  votes_against: number | null;
  status: SessionMotion['status'];
  created_at: string;
}

export function attendanceToRollCall(status: AttendanceStatus): RollCallStatus {
  if (status === 'Absent') return 'absent';
  if (
    status === 'Present' ||
    status === 'Present On Account' ||
    status === 'In Break' ||
    status === 'Restroom Break' ||
    status === 'Technical Issue' ||
    status === 'Stepped Out'
  ) {
    return 'present';
  }
  return 'unmarked';
}

export function buildMembersFromParticipants(
  participants: Participant[],
  existingMembers: CommitteeMember[] = []
): CommitteeMember[] {
  const existingByParticipant = new Map<string, CommitteeMember>();
  for (const m of existingMembers) {
    if (m.participantId) existingByParticipant.set(m.participantId, m);
  }

  return participants
    .map((p) => {
      const existing = existingByParticipant.get(p.id);
      const label = p.country?.trim() || p.name;
      const matchedCountry = findCountryByName(p.country || p.name);
      const derivedRollCall = attendanceToRollCall(p.status);
      return {
        id: existing?.id ?? `participant-${p.id}`,
        participantId: p.id,
        name: label,
        code: matchedCountry?.code,
        isCustom: !matchedCountry,
        isObserver: existing?.isObserver ?? Boolean(matchedCountry?.defaultObserver),
        hasVeto: existing?.hasVeto ?? false,
        rollCall:
          existing?.rollCall === 'present_and_voting' && derivedRollCall === 'present'
            ? 'present_and_voting'
            : derivedRollCall,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function loadRemoteCommitteeSession(committee: string): Promise<Partial<MunSessionState> | null> {
  const supabase = getSupabase();
  const [sessionRes, membersRes, motionsRes] = await Promise.all([
    supabase
      .from('committee_sessions')
      .select('*')
      .eq('committee', committee)
      .maybeSingle<SessionRow>(),
    supabase
      .from('committee_session_members')
      .select('*')
      .eq('committee', committee)
      .returns<SessionMemberRow[]>(),
    supabase
      .from('committee_motions')
      .select('*')
      .eq('committee', committee)
      .order('created_at', { ascending: false })
      .returns<MotionRow[]>(),
  ]);

  // If the new migration has not been applied yet, signal cleanly so UI keeps local mode.
  if (sessionRes.error?.code === '42P01' || sessionRes.error?.code === 'PGRST205') {
    throw new Error('SESSION_MIGRATION_MISSING');
  }
  const session = requireData(sessionRes);
  const memberRows = requireData(membersRes) ?? [];
  const motionRows = requireData(motionsRes) ?? [];

  if (!session && memberRows.length === 0 && motionRows.length === 0) {
    return null;
  }

  return {
    committeeName: committee,
    linkedCommittee: committee,
    agenda: session?.agenda ?? '',
    rollCallCompleted: session?.roll_call_completed ?? false,
    gsl: session?.gsl_state,
    mod: session?.mod_state,
    unmod: session?.unmod_state,
    singleSpeaker: session?.single_speaker_state,
    voting: session?.voting_state,
    members: memberRows.map((row) => ({
      id: row.member_id,
      participantId: row.participant_id ?? undefined,
      name: row.name,
      code: row.country_code ?? undefined,
      isCustom: row.is_custom,
      isObserver: row.is_observer,
      hasVeto: row.has_veto,
      rollCall: row.roll_call,
    })),
    motions: motionRows.map((m) => ({
      id: m.id,
      type: m.type,
      title: m.title,
      proposerId: m.proposer_id,
      proposerName: m.proposer_name,
      totalMinutes: m.total_minutes ?? undefined,
      speakerSeconds: m.speaker_seconds ?? undefined,
      votesFor: m.votes_for ?? undefined,
      votesAgainst: m.votes_against ?? undefined,
      status: m.status,
      createdAt: new Date(m.created_at).getTime(),
    })),
  };
}

export async function saveRemoteCommitteeSession(
  committee: string,
  state: MunSessionState,
  userId?: string | null
): Promise<void> {
  const supabase = getSupabase();
  const sessionRes = await supabase.from('committee_sessions').upsert(
    {
      committee,
      agenda: state.agenda,
      roll_call_completed: state.rollCallCompleted,
      gsl_state: state.gsl,
      mod_state: state.mod,
      unmod_state: state.unmod,
      single_speaker_state: state.singleSpeaker,
      voting_state: state.voting,
      updated_by: userId ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'committee' }
  );
  if (sessionRes.error) {
    if (sessionRes.error.code === '42P01' || sessionRes.error.code === 'PGRST205') {
      throw new Error('SESSION_MIGRATION_MISSING');
    }
    throw new Error(sessionRes.error.message);
  }

  // Upsert current members.
  if (state.members.length > 0) {
    const memberPayload = state.members.map((m) => ({
      committee,
      member_id: m.id,
      participant_id: m.participantId ?? null,
      name: m.name,
      country_code: m.code ?? null,
      is_custom: Boolean(m.isCustom),
      is_observer: Boolean(m.isObserver),
      has_veto: Boolean(m.hasVeto),
      roll_call: m.rollCall,
      updated_at: new Date().toISOString(),
    }));
    const membersRes = await supabase
      .from('committee_session_members')
      .upsert(memberPayload, { onConflict: 'committee,member_id' });
    if (membersRes.error) throw new Error(membersRes.error.message);
  }

  // Upsert motions.
  if (state.motions.length > 0) {
    const motionPayload = state.motions.map((m) => ({
      id: m.id,
      committee,
      type: m.type,
      title: m.title,
      proposer_id: m.proposerId,
      proposer_name: m.proposerName,
      total_minutes: m.totalMinutes ?? null,
      speaker_seconds: m.speakerSeconds ?? null,
      votes_for: m.votesFor ?? null,
      votes_against: m.votesAgainst ?? null,
      status: m.status,
      created_at: new Date(m.createdAt).toISOString(),
    }));
    const motionsRes = await supabase
      .from('committee_motions')
      .upsert(motionPayload, { onConflict: 'id' });
    if (motionsRes.error) throw new Error(motionsRes.error.message);
  }
}

export async function deleteRemoteMotion(motionId: string): Promise<void> {
  const supabase = getSupabase();
  const res = await supabase.from('committee_motions').delete().eq('id', motionId);
  if (res.error && res.error.code !== '42P01' && res.error.code !== 'PGRST205') {
    throw new Error(res.error.message);
  }
}

export async function deleteRemoteSessionMember(
  committee: string,
  memberId: string
): Promise<void> {
  const supabase = getSupabase();
  const res = await supabase
    .from('committee_session_members')
    .delete()
    .eq('committee', committee)
    .eq('member_id', memberId);
  if (res.error && res.error.code !== '42P01' && res.error.code !== 'PGRST205') {
    throw new Error(res.error.message);
  }
}

export function rollCallToAttendance(status: RollCallStatus): AttendanceStatus | null {
  if (status === 'present' || status === 'present_and_voting') return 'Present';
  if (status === 'absent') return 'Absent';
  return null;
}

export async function syncMemberAttendanceToTracker(
  participantIds: string[],
  rollCall: RollCallStatus,
  day?: ConferenceDay
): Promise<void> {
  const attendanceStatus = rollCallToAttendance(rollCall);
  if (!attendanceStatus || participantIds.length === 0) return;
  const { setParticipantAttendance } = await import('@/lib/actions');
  await setParticipantAttendance(participantIds, attendanceStatus, 'status', day);
}
