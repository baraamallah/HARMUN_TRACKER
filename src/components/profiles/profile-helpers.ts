import type * as React from 'react';
import { format, isValid, parseISO } from 'date-fns';
import {
  AlertOctagon,
  BookUser,
  Briefcase,
  CheckCircle,
  Coffee,
  Globe,
  GraduationCap,
  Info,
  Landmark,
  LogOutIcon,
  Mail,
  Network,
  Phone,
  Plane,
  UserCheck,
  UserRound,
  Users2,
  UserX,
  Wrench,
  XCircle,
} from 'lucide-react';
import type { AttendanceStatus, Participant, StaffAttendanceStatus, StaffMember } from '@/types';

export interface ProfileStatusOption<T extends string> {
  status: T;
  label: string;
  icon: React.ElementType;
}

export interface ProfileDetailItem {
  label: string;
  value: string;
  icon: React.ElementType;
  valueClassName?: string;
}

export interface ProfileTimestampItem {
  label: string;
  value: string;
  highlight?: boolean;
}

export const PARTICIPANT_ATTENDANCE_OPTIONS: ProfileStatusOption<AttendanceStatus>[] = [
  { status: 'Present', label: 'Present', icon: CheckCircle },
  { status: 'Absent', label: 'Absent', icon: XCircle },
  { status: 'Present On Account', label: 'Present (On Account)', icon: AlertOctagon },
  { status: 'In Break', label: 'In Break', icon: Coffee },
  { status: 'Restroom Break', label: 'Restroom Break', icon: UserRound },
  { status: 'Technical Issue', label: 'Technical Issue', icon: Wrench },
  { status: 'Stepped Out', label: 'Stepped Out', icon: LogOutIcon },
];

export const STAFF_STATUS_OPTIONS: ProfileStatusOption<StaffAttendanceStatus>[] = [
  { status: 'On Duty', label: 'On Duty', icon: UserCheck },
  { status: 'Off Duty', label: 'Off Duty', icon: UserX },
  { status: 'On Break', label: 'On Break', icon: Coffee },
  { status: 'Away', label: 'Away', icon: Plane },
];

export function formatProfileTimestamp(value: string | null | undefined, pattern = 'PP p'): string {
  if (!value || typeof value !== 'string') return 'N/A';
  const parsed = parseISO(value);
  return isValid(parsed) ? format(parsed, pattern) : 'N/A';
}

export function buildParticipantDetails(participant: Participant): ProfileDetailItem[] {
  return [
    { label: 'Participant ID', value: participant.id, icon: Info, valueClassName: 'min-w-0 break-all font-mono text-xs' },
    { label: 'School', value: participant.school, icon: Landmark },
    { label: 'Committee', value: participant.committee, icon: BookUser },
    { label: 'Country', value: participant.country || 'Not set', icon: Globe },
    { label: 'Class/Grade', value: participant.classGrade || 'Not set', icon: GraduationCap },
    { label: 'Email', value: participant.email || 'Not set', icon: Mail, valueClassName: 'break-all' },
    { label: 'Phone', value: participant.phone || 'Not set', icon: Phone },
  ];
}

export function buildParticipantTimestamps(participant: Participant): ProfileTimestampItem[] {
  const items: ProfileTimestampItem[] = [
    { label: 'Profile Created', value: formatProfileTimestamp(participant.createdAt, 'PP p') },
    { label: 'Last Updated', value: formatProfileTimestamp(participant.updatedAt, 'PP p') },
  ];
  const checkIn = formatProfileTimestamp(participant.checkInTime, 'PPpp');
  if (participant.attended && checkIn !== 'N/A') {
    items.push({ label: 'Checked In', value: checkIn, highlight: true });
  }
  return items;
}

export function buildStaffDetails(staffMember: StaffMember): ProfileDetailItem[] {
  const items: ProfileDetailItem[] = [
    { label: 'Staff ID', value: staffMember.id, icon: Info, valueClassName: 'min-w-0 break-all font-mono text-xs' },
    { label: 'Role', value: staffMember.role, icon: Briefcase },
    { label: 'Department', value: staffMember.department || 'N/A', icon: Users2 },
    { label: 'Team', value: staffMember.team || 'N/A', icon: Network },
    { label: 'Email', value: staffMember.email || 'N/A', icon: Mail, valueClassName: 'break-all' },
    { label: 'Phone', value: staffMember.phone || 'N/A', icon: Phone },
  ];
  if (staffMember.contactInfo) {
    items.push({ label: 'Other Contact', value: staffMember.contactInfo, icon: Info });
  }
  return items;
}

export function buildStaffTimestamps(staffMember: StaffMember): ProfileTimestampItem[] {
  return [
    { label: 'Profile Created', value: formatProfileTimestamp(staffMember.createdAt, 'PP p') },
    { label: 'Last Updated', value: formatProfileTimestamp(staffMember.updatedAt, 'PP p') },
  ];
}
