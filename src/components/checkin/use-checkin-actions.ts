'use client';

import * as React from 'react';
import { useToast } from '@/hooks/use-toast';
import { getStaffMemberById, setStaffAttendance } from '@/lib/actions';
import {
  quickSetParticipantStatusClient,
  resetParticipantAttendanceClient,
} from '@/lib/checkin-client';
import type {
  AttendanceStatus,
  Participant,
  StaffAttendanceStatus,
  StaffMember,
  UserRole,
} from '@/types';

export function useParticipantCheckinActions({
  participant,
  recordId,
  userAppRole,
  setParticipant,
  setPageError,
  refreshRecord,
}: {
  participant: Participant | null;
  recordId: string | null;
  userAppRole: UserRole | null;
  setParticipant: React.Dispatch<React.SetStateAction<Participant | null>>;
  setPageError: React.Dispatch<React.SetStateAction<string | null>>;
  refreshRecord: (id?: string | null) => void;
}) {
  const { toast } = useToast();
  const [isPending, setIsPending] = React.useState(false);
  const [isResetConfirmationOpen, setIsResetConfirmationOpen] = React.useState(false);

  const handleStatusUpdate = React.useCallback(
    async (newStatus: AttendanceStatus, isCheckIn = false) => {
      if (!participant || isPending) return;
      setPageError(null);
      setIsPending(true);
      try {
        const result = await quickSetParticipantStatusClient(participant.id, newStatus, {
          isCheckIn,
          day: participant.day,
        });
        if (!result.success || !result.participant) throw new Error(result.message);
        setParticipant(result.participant);
        toast({
          title: isCheckIn ? 'Check-in recorded' : 'Attendance saved',
          description: result.participant.name,
        });
      } catch (error) {
        toast({
          title: 'Could not save attendance',
          description: error instanceof Error ? error.message : undefined,
          variant: 'destructive',
        });
        refreshRecord(recordId);
      } finally {
        setIsPending(false);
      }
    },
    [isPending, participant, recordId, refreshRecord, setPageError, setParticipant, toast],
  );

  const handleResetAttendance = React.useCallback(async () => {
    if (!participant || isPending || userAppRole === 'session_manager') return;
    setPageError(null);
    setIsResetConfirmationOpen(false);
    setIsPending(true);
    try {
      const result = await resetParticipantAttendanceClient(participant.id, participant.day);
      if (!result.success || !result.participant) throw new Error(result.message);
      setParticipant(result.participant);
      toast({ title: 'Attendance reset', description: result.participant.name });
    } catch (error) {
      toast({
        title: 'Could not reset attendance',
        description: error instanceof Error ? error.message : undefined,
        variant: 'destructive',
      });
      refreshRecord(recordId);
    } finally {
      setIsPending(false);
    }
  }, [
    isPending,
    participant,
    recordId,
    refreshRecord,
    setPageError,
    setParticipant,
    toast,
    userAppRole,
  ]);

  return {
    isPending,
    isResetConfirmationOpen,
    setIsResetConfirmationOpen,
    handleStatusUpdate,
    handleResetAttendance,
  };
}

export function useStaffCheckinActions({
  staffMember,
  recordId,
  isAuthenticated,
  setStaffMember,
  setPageError,
  refreshRecord,
}: {
  staffMember: StaffMember | null;
  recordId: string | null;
  isAuthenticated: boolean;
  setStaffMember: React.Dispatch<React.SetStateAction<StaffMember | null>>;
  setPageError: React.Dispatch<React.SetStateAction<string | null>>;
  refreshRecord: (id?: string | null) => void;
}) {
  const { toast } = useToast();
  const [isPending, setIsPending] = React.useState(false);

  const handleStatusUpdate = React.useCallback(
    async (newStatus: StaffAttendanceStatus, checkIn = false) => {
      if (!staffMember || !isAuthenticated || isPending) return;
      setPageError(null);
      setIsPending(true);
      try {
        await setStaffAttendance(
          [staffMember.id],
          newStatus,
          checkIn ? 'check_in' : 'status',
          staffMember.day,
        );
        setStaffMember(await getStaffMemberById(staffMember.id));
        toast({
          title: checkIn ? 'Check-in recorded' : 'Attendance saved',
          description: staffMember.name,
        });
      } catch (error) {
        toast({
          title: 'Could not save attendance',
          description: error instanceof Error ? error.message : undefined,
          variant: 'destructive',
        });
        refreshRecord(recordId);
      } finally {
        setIsPending(false);
      }
    },
    [isAuthenticated, isPending, recordId, refreshRecord, setPageError, setStaffMember, staffMember, toast],
  );

  return {
    isPending,
    handleStatusUpdate,
  };
}
