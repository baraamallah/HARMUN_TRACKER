import { getPublicSupabase, getSupabase, requireData } from '@/lib/supabase';
import { getGoogleDriveImageSrc } from '@/lib/utils';
import type { AttendanceStatus, ConferenceDay, Participant, StaffAttendanceStatus, StaffMember } from '@/types';

type Directory = 'schools' | 'committees' | 'staff_teams';
type Roster = 'participants' | 'staff_members';
type AttendanceOperation = 'status' | 'check_in' | 'reset';
type ParticipantFields = Partial<Pick<Participant, 'name' | 'school' | 'committee' | 'country' | 'classGrade' | 'email' | 'phone' | 'notes' | 'additionalDetails' | 'imageUrl'>>;
type StaffFields = Partial<Pick<StaffMember, 'name' | 'role' | 'department' | 'team' | 'email' | 'phone' | 'contactInfo' | 'notes' | 'imageUrl'>>;

export type PublicRollCallEntry = Pick<Participant, 'id' | 'name' | 'school' | 'committee' | 'country' | 'status'> & { day: ConferenceDay };
type ParticipantRow = PublicRollCallEntry & {
  email: string; phone: string; notes: string; class_grade: string; additional_details: string; image_url: string;
  created_at: string; updated_at: string; attended: boolean; checked_in_at: string | null; restroom_started_at: string | null;
  day1_attended: boolean; day2_attended: boolean; day1_checked_in_at: string | null; day2_checked_in_at: string | null;
};
type StaffRow = Pick<StaffMember, 'id' | 'name' | 'role' | 'department' | 'email' | 'phone' | 'notes' | 'status'> & {
  team: string | null; contact_info: string; image_url: string; created_at: string;
  updated_at: string; status_updated_at: string; day: ConferenceDay; checked_in_at: string | null;
};

// Keyset pagination keeps rosters and exports complete beyond PostgREST's per-request limit.
async function readPages<T>(fetchPage: (after?: string) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  key: (row: T) => string) {
  const rows: T[] = [];
  let after: string | undefined;
  while (true) {
    const page = requireData(await fetchPage(after)) ?? [];
    if (!page.length) return rows;
    rows.push(...page);
    after = key(page[page.length - 1]);
  }
}

function toParticipant(row: ParticipantRow): Participant {
  return {
    id: row.id, name: row.name, school: row.school, committee: row.committee, country: row.country,
    status: row.status, day: row.day, email: row.email, phone: row.phone, notes: row.notes,
    classGrade: row.class_grade, additionalDetails: row.additional_details, imageUrl: getGoogleDriveImageSrc(row.image_url),
    createdAt: row.created_at, updatedAt: row.updated_at, attended: row.attended, checkInTime: row.checked_in_at,
    restroomBreakStartTime: row.restroom_started_at, dayAttendance: { day1: row.day1_attended, day2: row.day2_attended },
    checkInTimes: { day1: row.day1_checked_in_at, day2: row.day2_checked_in_at },
  };
}

function toStaff(row: StaffRow): StaffMember {
  return {
    id: row.id, name: row.name, role: row.role, department: row.department, team: row.team ?? '', status: row.status,
    day: row.day, email: row.email, phone: row.phone, notes: row.notes, contactInfo: row.contact_info,
    imageUrl: getGoogleDriveImageSrc(row.image_url), createdAt: row.created_at,
    updatedAt: new Date(row.status_updated_at) > new Date(row.updated_at) ? row.status_updated_at : row.updated_at,
    checkInTime: row.checked_in_at,
  };
}

export async function getParticipants(signal?: AbortSignal) {
  const rows = await readPages<ParticipantRow>(after => {
    const query = getSupabase().from('participant_roster').select('*').order('id').limit(500);
    if (signal) query.abortSignal(signal);
    return (after ? query.gt('id', after) : query).returns<ParticipantRow[]>();
  }, row => row.id);
  return rows.map(toParticipant);
}

export async function getStaffMembers(signal?: AbortSignal) {
  const rows = await readPages<StaffRow>(after => {
    const query = getSupabase().from('staff_roster').select('*').order('id').limit(500);
    if (signal) query.abortSignal(signal);
    return (after ? query.gt('id', after) : query).returns<StaffRow[]>();
  }, row => row.id);
  return rows.map(toStaff);
}

export async function getParticipantById(id: string) {
  const row = requireData(await getSupabase().from('participant_roster').select('*').eq('id', id).maybeSingle<ParticipantRow>());
  return row ? toParticipant(row) : null;
}

export async function getStaffMemberById(id: string) {
  const row = requireData(await getSupabase().from('staff_roster').select('*').eq('id', id).maybeSingle<StaffRow>());
  return row ? toStaff(row) : null;
}

type PublicRollCallSummary = {
  current_day: ConferenceDay;
  day: ConferenceDay;
  named_roll_call: boolean;
  present: number;
  absent: number;
  other: number;
};

export async function getPublicRollCall(selection: 'current' | ConferenceDay, signal?: AbortSignal) {
  const publicClient = getPublicSupabase();
  const summaryQuery = publicClient.rpc('public_roll_call_summary', { p_day: selection === 'current' ? null : selection });
  if (signal) summaryQuery.abortSignal(signal);
  const result = await summaryQuery.single<PublicRollCallSummary>();
  // Older databases expose the legacy projection. Wait for the privacy migration
  // instead of falling back to its unrestricted named attendance rows.
  if (result.error?.code === 'PGRST202') return null;
  const summary = requireData(result);
  if (!summary) throw new Error('Public Sheets are unavailable.');

  const rows = summary.named_roll_call === true ? await readPages<PublicRollCallEntry>(after => {
    const query = publicClient.from('public_roll_call').select('id,day,name,school,committee,country,status')
      .eq('day', summary.day).order('id').limit(500);
    if (signal) query.abortSignal(signal);
    return (after ? query.gt('id', after) : query).returns<PublicRollCallEntry[]>();
  }, row => row.id) : [];

  return {
    currentDay: summary.current_day,
    day: summary.day,
    namedRollCall: summary.named_roll_call === true,
    totals: { present: summary.present, absent: summary.absent, other: summary.other },
    rows,
  };
}

export async function getConferenceSettings(signal?: AbortSignal) {
  const query = getSupabase().from('conference_settings').select('*');
  if (signal) query.abortSignal(signal);
  const settings = requireData(await query.single<{
    current_day: ConferenceDay;
    default_participant_status: AttendanceStatus;
    default_staff_status: StaffAttendanceStatus;
    restroom_alert_minutes: number;
  }>());
  if (!settings) throw new Error('Conference settings are unavailable.');
  return settings;
}

export async function updateConferenceSettings(values: {
  p_participant_status?: AttendanceStatus;
  p_staff_status?: StaffAttendanceStatus;
  p_restroom_minutes?: number;
}) {
  requireData(await getSupabase().rpc('update_conference_settings', values));
}

export async function switchConferenceDayAction(day: ConferenceDay, expectedDay: ConferenceDay) {
  requireData(await getSupabase().rpc('switch_conference_day', { p_day: day, p_expected_day: expectedDay }));
  return { success: true, message: 'Both days’ attendance records are saved.' };
}

async function getDirectory(directory: Directory, signal?: AbortSignal) {
  const rows = await readPages<{ name: string }>(after => {
    const query = getSupabase().from(directory).select('name').order('name').limit(500);
    if (signal) query.abortSignal(signal);
    return (after ? query.gt('name', after) : query).returns<{ name: string }[]>();
  }, row => row.name);
  return rows.map(row => row.name);
}

export const getSystemSchools = (signal?: AbortSignal) => getDirectory('schools', signal);
export const getSystemCommittees = (signal?: AbortSignal) => getDirectory('committees', signal);
export const getSystemStaffTeams = (signal?: AbortSignal) => getDirectory('staff_teams', signal);

export async function changeDirectory(directory: Directory, name: string, remove = false) {
  requireData(await getSupabase().rpc('change_directory', { p_directory: directory, p_name: name, p_delete: remove }));
}

function participantValues(fields: ParticipantFields) {
  return {
    name: fields.name, school: fields.school, committee: fields.committee, country: fields.country,
    class_grade: fields.classGrade, email: fields.email, phone: fields.phone, notes: fields.notes,
    additional_details: fields.additionalDetails, image_url: fields.imageUrl,
  };
}

function staffValues(fields: StaffFields) {
  return {
    name: fields.name, role: fields.role, department: fields.department,
    team: fields.team === '' ? null : fields.team, email: fields.email, phone: fields.phone,
    contact_info: fields.contactInfo, notes: fields.notes, image_url: fields.imageUrl,
  };
}

export async function saveParticipant(fields: ParticipantFields, id: string, editing: boolean) {
  const table = getSupabase().from('participants');
  const values = participantValues(fields);
  const query = editing ? table.update(values).eq('id', id).select('id').single() : table.insert({ ...values, id });
  requireData(await query);
}

export async function saveStaff(fields: StaffFields, id?: string) {
  const table = getSupabase().from('staff_members');
  const values = staffValues(fields);
  const query = id ? table.update(values).eq('id', id).select('id').single() : table.insert(values);
  requireData(await query);
}

export async function deleteRosterEntries(roster: Roster, ids: string[]) {
  const deleted = requireData(await getSupabase().rpc('delete_roster_entries', { p_roster: roster, p_ids: ids }));
  return deleted as number;
}

export async function setParticipantAttendance(ids: string[], status: AttendanceStatus | null,
  operation: AttendanceOperation = 'status', expectedDay?: ConferenceDay) {
  requireData(await getSupabase().rpc('set_participant_attendance', {
    p_ids: ids, p_status: status, p_operation: operation, p_expected_day: expectedDay ?? null,
  }));
}

export async function setStaffAttendance(ids: string[], status: StaffAttendanceStatus | null,
  operation: AttendanceOperation = 'status', expectedDay?: ConferenceDay) {
  requireData(await getSupabase().rpc('set_staff_attendance', {
    p_ids: ids, p_status: status, p_operation: operation, p_expected_day: expectedDay ?? null,
  }));
}

export type ParticipantImportValidationResult = { detectedNewSchools: string[]; detectedNewCommittees: string[]; message?: string };
export type StaffImportValidationResult = { detectedNewTeams: string[]; message?: string };

function missing(values: (string | undefined)[], existing: string[]) {
  const known = new Set(existing);
  return [...new Set(values.map(value => value?.trim()).filter((value): value is string => !!value && !known.has(value)))];
}

export async function validateParticipantImportData(rows: ParticipantFields[]): Promise<ParticipantImportValidationResult> {
  const [schools, committees] = await Promise.all([getSystemSchools(), getSystemCommittees()]);
  return { detectedNewSchools: missing(rows.map(row => row.school), schools), detectedNewCommittees: missing(rows.map(row => row.committee), committees) };
}

export async function validateStaffImportData(rows: StaffFields[]): Promise<StaffImportValidationResult> {
  return { detectedNewTeams: missing(rows.map(row => row.team), await getSystemStaffTeams()) };
}

export async function importParticipants(rows: (ParticipantFields & { id: string })[], addDirectories: boolean) {
  return requireData(await getSupabase().rpc('import_participants', {
    p_rows: rows.map(row => ({ ...participantValues(row), id: row.id })), p_add_directories: addDirectories,
  })) as number;
}

export async function importStaff(rows: (StaffFields & { id: string })[], addDirectories: boolean) {
  return requireData(await getSupabase().rpc('import_staff', {
    p_rows: rows.map(row => ({ ...staffValues(row), id: row.id })), p_add_directories: addDirectories,
  })) as number;
}
