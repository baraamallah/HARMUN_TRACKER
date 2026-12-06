// src/lib/constants.ts
import { 
  CheckCircle, XCircle, Coffee, UserRound,
  Wrench, LogOutIcon, AlertOctagon, Users as UsersIcon,
} from 'lucide-react';
import type { AttendanceStatus, StaffAttendanceStatus } from '@/types';


export const ALL_ATTENDANCE_STATUSES_OPTIONS: { status: AttendanceStatus; label: string; icon: React.ElementType }[] = [
    { status: 'Present', label: 'Present', icon: CheckCircle },
    { status: 'Absent', label: 'Absent', icon: XCircle },
    { status: 'Present On Account', label: 'Present (On Account)', icon: AlertOctagon },
    { status: 'In Break', label: 'In Break', icon: Coffee },
    { status: 'Restroom Break', label: 'Restroom Break', icon: UserRound },
    { status: 'Technical Issue', label: 'Technical Issue', icon: Wrench },
    { status: 'Stepped Out', label: 'Stepped Out', icon: LogOutIcon },
];

export const ALL_STAFF_STATUS_FILTER_OPTIONS: { status: StaffAttendanceStatus | 'All' | 'Others'; label: string; }[] = [
    { status: 'All', label: 'All Statuses' },
    { status: 'On Duty', label: 'On Duty' },
    { status: 'Off Duty', label: 'Off Duty' },
    { status: 'Others', label: 'Others' },
    { status: 'On Break', label: 'On Break' },
    { status: 'Away', label: 'Away' },
];

export const STAFF_BULK_STATUS_OPTIONS: { status: StaffAttendanceStatus; label: string; icon: React.ElementType }[] = [
    { status: 'On Duty', label: 'On Duty', icon: UsersIcon },
    { status: 'Off Duty', label: 'Off Duty', icon: UsersIcon },
    { status: 'On Break', label: 'On Break', icon: UsersIcon },
    { status: 'Away', label: 'Away', icon: UsersIcon },
];
