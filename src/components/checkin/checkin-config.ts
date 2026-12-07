import type * as React from 'react';
import {
  CheckCircle,
  XCircle,
  UserCircleIcon,
  Coffee,
  AlertOctagon,
  Wrench,
  LogOutIcon,
  Plane,
} from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import type { AttendanceStatus, StaffAttendanceStatus } from '@/types';

export const OWNER_CONTACT_INFO =
  'If the problem persists, please contact the owner: baraa.elmallah@gmail.com or +961 76 791 088.';

export const PARTICIPANT_CHECKIN_STATUS_OPTIONS: {
  status: AttendanceStatus;
  label: string;
  icon: React.ElementType;
}[] = [
  { status: 'Present', label: 'Present', icon: CheckCircle },
  { status: 'Absent', label: 'Absent', icon: XCircle },
  { status: 'Present On Account', label: 'Present (On Account)', icon: AlertOctagon },
  { status: 'In Break', label: 'In Break', icon: Coffee },
  { status: 'Restroom Break', label: 'Restroom Break', icon: UserCircleIcon },
  { status: 'Technical Issue', label: 'Technical Issue', icon: Wrench },
  { status: 'Stepped Out', label: 'Stepped Out', icon: LogOutIcon },
];

export const STAFF_CHECKIN_OTHER_STATUS_OPTIONS: {
  status: StaffAttendanceStatus;
  label: string;
  icon: React.ElementType;
}[] = [
  { status: 'On Break', label: 'On Break', icon: Coffee },
  { status: 'Away', label: 'Away', icon: Plane },
];

export function getParticipantStatusBadgeClass(status: AttendanceStatus): string {
  switch (status) {
    case 'Present':
      return 'bg-green-100 text-green-700 border-green-400 dark:bg-green-900/50 dark:text-green-300 dark:border-green-600';
    case 'Absent':
      return 'bg-red-100 text-red-700 border-red-400 dark:bg-red-900/50 dark:text-red-300 dark:border-red-600';
    case 'Present On Account':
      return 'bg-blue-100 text-blue-700 border-blue-400 dark:bg-blue-900/50 dark:text-blue-300 dark:border-blue-600';
    case 'In Break':
    case 'Restroom Break':
      return 'bg-yellow-100 text-yellow-700 border-yellow-400 dark:bg-yellow-900/50 dark:text-yellow-300 dark:border-yellow-600';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-400 dark:bg-gray-700/50 dark:text-gray-300 dark:border-gray-500';
  }
}

export function getParticipantCardBorderColor(status?: AttendanceStatus): string {
  if (status === 'Present') return 'border-green-500';
  if (status === 'Absent') return 'border-red-500';
  return 'border-primary';
}

export function getStaffCardBorderColor(status?: StaffAttendanceStatus): string {
  switch (status) {
    case 'On Duty':
      return 'border-green-500';
    case 'Off Duty':
      return 'border-gray-500';
    case 'On Break':
      return 'border-yellow-500';
    case 'Away':
      return 'border-blue-500';
    default:
      return 'border-primary';
  }
}

export function formatCheckinTimestamp(
  value: string | null | undefined,
  pattern: string,
  fallback: string,
): string {
  if (!value) return fallback;
  const parsed = parseISO(value);
  return isValid(parsed) ? format(parsed, pattern) : fallback;
}
