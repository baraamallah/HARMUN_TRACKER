import type { getConferenceSettings } from '@/lib/actions';
import type { AttendanceStatus, ConferenceDay, StaffAttendanceStatus } from '@/types';

export type ConferenceSettingsData = Awaited<ReturnType<typeof getConferenceSettings>>;

export type SettingsDraft = {
  baseline: ConferenceSettingsData;
  participant: AttendanceStatus;
  staff: StaffAttendanceStatus;
  minutes: string;
};

export type DaySwitch = {
  from: ConferenceDay;
  to: ConferenceDay;
};

export type SettingsChangeFlags = {
  changedParticipant: boolean;
  changedStaff: boolean;
  changedMinutes: boolean;
};

export const DAY_LABELS: Record<ConferenceDay, string> = {
  day1: 'Day 1',
  day2: 'Day 2',
};

export const STAFF_STATUSES: StaffAttendanceStatus[] = ['On Duty', 'Off Duty', 'On Break', 'Away'];

export function toSettingsDraft(settings: ConferenceSettingsData): SettingsDraft {
  return {
    baseline: settings,
    participant: settings.default_participant_status,
    staff: settings.default_staff_status,
    minutes: String(settings.restroom_alert_minutes),
  };
}

export function deriveSettingsFormState(
  settings: ConferenceSettingsData | undefined,
  draft: SettingsDraft | null,
) {
  const values = draft ?? (settings ? toSettingsDraft(settings) : null);
  const changedParticipant = Boolean(values && values.participant !== values.baseline.default_participant_status);
  const changedStaff = Boolean(values && values.staff !== values.baseline.default_staff_status);
  const changedMinutes = Boolean(values && values.minutes !== String(values.baseline.restroom_alert_minutes));
  const dirty = changedParticipant || changedStaff || changedMinutes;
  const minutesNumber = Number(values?.minutes);
  const validMinutes = /^\d+$/.test(values?.minutes ?? '') && minutesNumber >= 1 && minutesNumber <= 120;

  return {
    values,
    changedParticipant,
    changedStaff,
    changedMinutes,
    dirty,
    minutesNumber,
    validMinutes,
  };
}

export function hasSettingsConflict(
  latest: ConferenceSettingsData,
  values: SettingsDraft,
  flags: SettingsChangeFlags,
  minutesNumber: number,
): boolean {
  const participantConflict =
    flags.changedParticipant &&
    latest.default_participant_status !== values.baseline.default_participant_status &&
    latest.default_participant_status !== values.participant;
  const staffConflict =
    flags.changedStaff &&
    latest.default_staff_status !== values.baseline.default_staff_status &&
    latest.default_staff_status !== values.staff;
  const minutesConflict =
    flags.changedMinutes &&
    latest.restroom_alert_minutes !== values.baseline.restroom_alert_minutes &&
    latest.restroom_alert_minutes !== minutesNumber;

  return participantConflict || staffConflict || minutesConflict;
}

export function buildSettingsUpdatePayload(
  values: SettingsDraft,
  flags: SettingsChangeFlags,
  minutesNumber: number,
) {
  return {
    ...(flags.changedParticipant && { p_participant_status: values.participant }),
    ...(flags.changedStaff && { p_staff_status: values.staff }),
    ...(flags.changedMinutes && { p_restroom_minutes: minutesNumber }),
  };
}

export function mergeConflictDraft(
  conflict: ConferenceSettingsData,
  values: SettingsDraft,
  flags: SettingsChangeFlags,
): SettingsDraft {
  return {
    ...toSettingsDraft(conflict),
    ...(flags.changedParticipant && { participant: values.participant }),
    ...(flags.changedStaff && { staff: values.staff }),
    ...(flags.changedMinutes && { minutes: values.minutes }),
  };
}

export function formatDaySwitchError(failure: unknown): string {
  const staleDay = failure instanceof Error && 'code' in failure && failure.code === '40001';
  if (staleDay) {
    return 'The active day changed. Close this dialog and review the current day before trying again.';
  }
  return failure instanceof Error ? failure.message : 'Could not switch the conference day.';
}

export function formatSettingsSaveError(failure: unknown): string {
  return failure instanceof Error ? failure.message : 'Could not save settings. Try again.';
}

export function canSaveSettings(
  form: ReturnType<typeof deriveSettingsFormState>,
  isPending: boolean,
  hasConflict: boolean,
): form is ReturnType<typeof deriveSettingsFormState> & { values: SettingsDraft } {
  return Boolean(form.values && form.dirty && form.validMinutes && !isPending && !hasConflict);
}
