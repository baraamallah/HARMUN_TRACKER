'use client';

import { getParticipants, getStaffMembers } from '@/lib/actions';
import type { Participant, StaffMember } from '@/types';
import { useLiveData } from './use-live-data';

const emptyParticipants: Participant[] = [];
const emptyStaff: StaffMember[] = [];

export function useParticipantRoster(enabled = true) {
  const feed = useLiveData(getParticipants, 'workspace', enabled);
  return { ...feed, items: feed.data ?? emptyParticipants };
}

export function useStaffRoster(enabled = true) {
  const feed = useLiveData(getStaffMembers, 'workspace', enabled);
  return { ...feed, items: feed.data ?? emptyStaff };
}
