import type { PublicRollCallEntry } from '@/lib/actions';
import { ALL_ATTENDANCE_STATUSES_OPTIONS } from '@/lib/constants';
import { matchesSearch } from '@/lib/dashboard-filters';
import { isEffectivelyAbsent } from '@/lib/utils';
import type { AttendanceStatus, ConferenceDay } from '@/types';

export type DayFilter = 'current' | ConferenceDay;
export type StatusFilter = 'all' | 'present' | 'absent' | 'others' | AttendanceStatus;

export interface PublicDirectoryFilterState {
  search: string;
  school: string;
  committee: string;
  country: string;
}

export const DAY_FILTER_OPTIONS = [
  { value: 'current', label: 'Current day' },
  { value: 'day1', label: 'Day 1' },
  { value: 'day2', label: 'Day 2' },
];

export const STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'present', label: 'All present' },
  { value: 'absent', label: 'All absent' },
  { value: 'others', label: 'Breaks & other' },
  ...ALL_ATTENDANCE_STATUSES_OPTIONS.map((option) => ({ value: option.status, label: option.label })),
];

export function isPresentStatus(status: AttendanceStatus): boolean {
  return status === 'Present' || status === 'Present On Account';
}

export function directoryOptions(values: (string | undefined)[], label: string) {
  const unique = [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) =>
    a.localeCompare(b),
  );
  return [{ value: 'all', label }, ...unique.map((value) => ({ value: `value:${value}`, label: value }))];
}

export function filterDirectoryRows(
  rows: PublicRollCallEntry[] | undefined,
  { search, school, committee, country }: PublicDirectoryFilterState,
): PublicRollCallEntry[] {
  return (rows ?? [])
    .filter(
      (row) =>
        (school === 'all' || school === `value:${row.school}`) &&
        (committee === 'all' || committee === `value:${row.committee}`) &&
        (country === 'all' || country === `value:${row.country}`) &&
        matchesSearch([row.name, row.school, row.committee, row.country], search),
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function filterRowsByStatus(rows: PublicRollCallEntry[], status: StatusFilter): PublicRollCallEntry[] {
  if (status === 'all') return rows;
  if (status === 'present') return rows.filter((row) => isPresentStatus(row.status));
  if (status === 'absent') return rows.filter((row) => isEffectivelyAbsent(row.status));
  if (status === 'others') return rows.filter((row) => !isPresentStatus(row.status) && !isEffectivelyAbsent(row.status));
  return rows.filter((row) => row.status === status);
}

export function countDirectoryAttendance(rows: PublicRollCallEntry[]) {
  const presentCount = rows.filter((row) => isPresentStatus(row.status)).length;
  const absentCount = rows.filter((row) => isEffectivelyAbsent(row.status)).length;
  const otherCount = rows.length - presentCount - absentCount;
  return { presentCount, absentCount, otherCount };
}

export interface PublicBoardData {
  currentDay: ConferenceDay;
  namedRollCall: boolean;
  totals: { present: number; absent: number; other: number };
  rows: PublicRollCallEntry[];
}

export function derivePublicViewFlags(
  live: { data?: { selection: DayFilter; rollCall: PublicBoardData | null }; loading: boolean; state: string; error: string | null },
  day: DayFilter,
) {
  const result = live.data?.selection === day ? live.data : undefined;
  const board = result?.rollCall;
  const setupPending = board === null;
  const loading = !setupPending && (live.loading || (!board && live.state !== 'error'));
  return {
    board,
    setupPending,
    loading,
    showLiveStatus: !setupPending,
    showError: !setupPending && Boolean(live.error),
    showInitialLoading: !live.data && loading,
    showTotals: live.data?.rollCall?.namedRollCall === false,
    showNamedBoard: Boolean(board?.namedRollCall),
    rows: board?.rows ?? [],
  };
}
