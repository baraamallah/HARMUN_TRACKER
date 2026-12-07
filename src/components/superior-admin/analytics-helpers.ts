import { Briefcase, School, UserCheck, Users } from 'lucide-react';
import type { Metric, SyncState } from '@/components/dashboard/Workspace';
import type { Participant, StaffMember } from '@/types';

export function canAccessAnalytics(
  loggedInUser: unknown,
  userAppRole: string | null | undefined,
  canAccessFlag?: boolean,
): boolean {
  return Boolean(loggedInUser) && (userAppRole === 'owner' || Boolean(canAccessFlag));
}

export function combineSyncStates(first: SyncState, second: SyncState): SyncState {
  if (first === 'error' || second === 'error') return 'error';
  if (first === 'live' && second === 'live') return 'live';
  if (first === 'cached' || second === 'cached') return 'cached';
  return 'connecting';
}

export function getOldestUpdatedAt(first: number | null, second: number | null): number | null {
  return first && second ? Math.min(first, second) : null;
}

export function buildAnalyticsMetrics(participants: Participant[], staff: StaffMember[]): Metric[] {
  const present = participants.filter(
    (participant) => participant.status === 'Present' || participant.status === 'Present On Account',
  ).length;
  const onDuty = staff.filter((member) => member.status === 'On Duty').length;
  const schoolCount = new Set(participants.map((participant) => participant.school).filter(Boolean)).size;

  return [
    { label: 'Participants', value: participants.length, detail: 'Registered delegates', icon: Users },
    { label: 'Present now', value: present, detail: 'Present and present on account', icon: UserCheck, tone: 'blue' },
    { label: 'Staff members', value: staff.length, detail: `${onDuty} currently on duty`, icon: Briefcase, tone: 'amber' },
    { label: 'Schools represented', value: schoolCount, detail: 'Across the participant roster', icon: School, tone: 'rose' },
  ];
}

export function buildDistributionRows(values: string[]): { label: string; count: number; percent: number }[] {
  const counts = new Map<string, number>();
  for (const value of values) {
    const key = value || 'Unassigned';
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const total = values.length || 1;
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([label, count]) => ({
      label,
      count,
      percent: (count / total) * 100,
    }));
}
