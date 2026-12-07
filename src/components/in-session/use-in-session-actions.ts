'use client';

import { useState, useCallback, useMemo, useRef } from 'react';
import { setParticipantAttendance } from '@/lib/actions';
import { useToast } from '@/hooks/use-toast';
import type { AttendanceStatus, Participant } from '@/types';

export function useScopedSelection(scope: string) {
  const [selection, setSelection] = useState<{ scope: string; ids: string[] }>({
    scope: '',
    ids: [],
  });

  const selectedIds = useMemo(
    () => (selection.scope === scope ? selection.ids : []),
    [selection, scope],
  );
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const clearSelection = useCallback(() => {
    setSelection({ scope, ids: [] });
  }, [scope]);

  const toggleSelectAll = useCallback(
    (visibleIds: string[]) => {
      setSelection((current) => {
        const activeIds = new Set(current.scope === scope ? current.ids : []);
        const allVisibleSelected = visibleIds.every(id => activeIds.has(id));
        const nextIds = allVisibleSelected ? [] : visibleIds;
        return { scope, ids: nextIds };
      });
    },
    [scope],
  );

  const toggleSelect = useCallback(
    (id: string) => {
      setSelection((current) => {
        const activeIds = current.scope === scope ? current.ids : [];
        const nextIds = activeIds.includes(id)
          ? activeIds.filter((item) => item !== id)
          : [...activeIds, id];
        return { scope, ids: nextIds };
      });
    },
    [scope],
  );

  return {
    selectedIds,
    selectedIdSet,
    clearSelection,
    toggleSelectAll,
    toggleSelect,
  };
}

export function useInSessionActions({
  participants,
  selectedIds,
  clearSelection,
  refreshRoster,
}: {
  participants: Participant[];
  selectedIds: string[];
  clearSelection: () => void;
  refreshRoster: () => void;
}) {
  const { toast } = useToast();
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const bulkRunning = useRef(false);

  const participantById = useMemo(
    () => new Map(participants.map((participant) => [participant.id, participant])),
    [participants],
  );

  const updateParticipantStatus = useCallback(
    async (id: string, status: AttendanceStatus) => {
      const participant = participantById.get(id);
      if (!participant) throw new Error('The attendee is no longer in this session.');
      await setParticipantAttendance([id], status, 'status', participant.day);
      refreshRoster();
    },
    [participantById, refreshRoster],
  );

  const handleBulkStatusUpdate = useCallback(
    async (status: AttendanceStatus) => {
      const ids = selectedIds.filter((id) => participantById.has(id));
      if (!ids.length || bulkRunning.current) return;
      bulkRunning.current = true;
      setIsBulkUpdating(true);
      try {
        await setParticipantAttendance(ids, status, 'status', participants[0]?.day);
        refreshRoster();
        toast({ title: 'Attendance saved', description: `${ids.length} delegates updated.` });
        clearSelection();
      } catch (error) {
        toast({
          title: 'Bulk update failed',
          description: error instanceof Error ? error.message : 'Could not save attendance.',
          variant: 'destructive',
        });
      } finally {
        bulkRunning.current = false;
        setIsBulkUpdating(false);
      }
    },
    [clearSelection, participantById, participants, refreshRoster, selectedIds, toast],
  );

  const handleUpdateStatus = useCallback(async (id: string, status: AttendanceStatus) => {
    try {
      await updateParticipantStatus(id, status);
    } catch (error) {
      toast({
        title: 'Could not save attendance',
        description: error instanceof Error ? error.message : undefined,
        variant: 'destructive',
      });
    }
  }, [updateParticipantStatus, toast]);

  const handleRestroomToggle = useCallback(
    async (participant: Participant) => {
      const newStatus: AttendanceStatus =
        participant.status === 'Restroom Break' ? 'Present' : 'Restroom Break';
      try {
        await updateParticipantStatus(participant.id, newStatus);
      } catch (err: unknown) {
        toast({
          title: 'Error',
          description: err instanceof Error ? err.message : 'Could not update status.',
          variant: 'destructive',
        });
      }
    },
    [toast, updateParticipantStatus],
  );

  const handleMarkBack = useCallback(
    async (participantId: string) => {
      try {
        await updateParticipantStatus(participantId, 'Present');
        toast({ title: 'Marked as Back', description: 'Status updated to Present.' });
      } catch (err: unknown) {
        toast({
          title: 'Error',
          description: err instanceof Error ? err.message : 'Could not update status.',
          variant: 'destructive',
        });
      }
    },
    [toast, updateParticipantStatus],
  );

  return {
    isBulkUpdating,
    handleUpdateStatus,
    handleBulkStatusUpdate,
    handleRestroomToggle,
    handleMarkBack,
  };
}
