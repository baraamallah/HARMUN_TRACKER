import type { AttendanceStatus, Participant, StaffAttendanceStatus, StaffMember } from '@/types';
import { isEffectivelyAbsent } from '@/lib/utils';

export type ParticipantStatusFilterValue = 'All' | 'Present' | 'Absent' | 'Others';
export type ParticipantDayFilterValue = 'All' | 'Day 1' | 'Day 2' | 'Both Days';
export type StaffQuickStatusFilter = StaffAttendanceStatus | 'All' | 'Others';

export function isOtherParticipantStatus(status: AttendanceStatus): boolean {
  return status === 'In Break' || status === 'Restroom Break' || status === 'Technical Issue';
}

export function isPresentParticipantStatus(status: AttendanceStatus): boolean {
  return !isEffectivelyAbsent(status) && (status === 'Present' || status === 'Present On Account');
}

export function filterParticipantsByDayAndStatus(
  participants: Participant[],
  dayFilter: ParticipantDayFilterValue,
  statusFilter: ParticipantStatusFilterValue
): Participant[] {
  let list = participants;
  if (dayFilter === 'Day 1') {
    list = list.filter((p) => Boolean(p.dayAttendance?.day1));
  } else if (dayFilter === 'Day 2') {
    list = list.filter((p) => Boolean(p.dayAttendance?.day2));
  } else if (dayFilter === 'Both Days') {
    list = list.filter((p) => Boolean(p.dayAttendance?.day1) && Boolean(p.dayAttendance?.day2));
  }

  if (statusFilter === 'Present') {
    return list.filter((p) => isPresentParticipantStatus(p.status));
  }
  if (statusFilter === 'Absent') {
    return list.filter((p) => isEffectivelyAbsent(p.status));
  }
  if (statusFilter === 'Others') {
    return list.filter((p) => isOtherParticipantStatus(p.status));
  }
  return list;
}

export function computeParticipantStats(participants: Participant[]) {
  let currentDayPresent = 0;
  let currentDayAbsent = 0;
  let currentDayOthers = 0;

  for (const participant of participants) {
    if (isPresentParticipantStatus(participant.status)) {
      currentDayPresent += 1;
    } else if (isEffectivelyAbsent(participant.status)) {
      currentDayAbsent += 1;
    } else if (isOtherParticipantStatus(participant.status)) {
      currentDayOthers += 1;
    }
  }

  return {
    total: participants.length,
    currentDayPresent,
    currentDayAbsent,
    currentDayOthers,
  };
}

export function filterStaffByQuickStatus(
  staffMembers: StaffMember[],
  quickStatusFilter: StaffQuickStatusFilter
): StaffMember[] {
  if (quickStatusFilter === 'All') return staffMembers;
  if (quickStatusFilter === 'Others') {
    return staffMembers.filter((s) => s.status === 'On Break' || s.status === 'Away');
  }
  return staffMembers.filter((s) => s.status === quickStatusFilter);
}

export function computeStaffStats(staffMembers: StaffMember[]) {
  let onDuty = 0;
  let offDuty = 0;
  let onBreak = 0;
  let away = 0;

  for (const staff of staffMembers) {
    if (staff.status === 'On Duty') onDuty += 1;
    else if (staff.status === 'Off Duty') offDuty += 1;
    else if (staff.status === 'On Break') onBreak += 1;
    else if (staff.status === 'Away') away += 1;
  }

  return {
    total: staffMembers.length,
    onDuty,
    offDuty,
    onBreak,
    away,
    others: onBreak + away,
  };
}

export function pruneSelectedIds<T extends { id: string }>(
  currentIds: string[],
  items: T[]
): string[] {
  if (currentIds.length === 0) return currentIds;
  const validIds = new Set(items.map((item) => item.id));
  const next = currentIds.filter((id) => validIds.has(id));
  return next.length === currentIds.length ? currentIds : next;
}

export function sortRosterItems<T, K extends keyof T>(
  items: T[],
  sortKey: K,
  sortOrder: 'asc' | 'desc'
): T[] {
  return [...items].sort((a, b) => {
    const valA = String(a[sortKey] ?? '');
    const valB = String(b[sortKey] ?? '');
    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });
}

export function fallbackText(value: string | null | undefined, fallback = 'N/A'): string {
  return value || fallback;
}

export function canPerformRosterAction(
  userAppRole: string | null | undefined,
  permissionFlag?: boolean
): boolean {
  if (userAppRole === 'owner') return true;
  if (userAppRole === 'admin') {
    return permissionFlag === undefined ? true : Boolean(permissionFlag);
  }
  return false;
}
