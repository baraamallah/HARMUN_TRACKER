'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { Participant, AttendanceStatus } from '@/types';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Edit3,
  Trash2,
  MoreHorizontal,
  CheckCircle,
  XCircle,
  AlertOctagon,
  Coffee,
  UserRound,
  Wrench,
  LogOutIcon,
  Loader2,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { setParticipantAttendance, deleteRosterEntries } from '@/lib/actions';
import { useAuth } from '@/hooks/use-auth';
import { RosterDeleteConfirmDialog } from '@/components/roster/RosterDeleteConfirmDialog';
import { RosterStatusSubmenu, type RosterStatusOption } from '@/components/roster/RosterStatusSubmenu';
import { canPerformRosterAction } from '@/components/roster/roster-helpers';

const PARTICIPANT_ATTENDANCE_OPTIONS: readonly RosterStatusOption<AttendanceStatus>[] = [
  { status: 'Present', label: 'Present', icon: CheckCircle },
  { status: 'Absent', label: 'Absent', icon: XCircle },
  { status: 'Present On Account', label: 'Present (On Account)', icon: AlertOctagon },
  { status: 'In Break', label: 'In Break', icon: Coffee },
  { status: 'Restroom Break', label: 'Restroom Break', icon: UserRound },
  { status: 'Technical Issue', label: 'Technical Issue', icon: Wrench },
  { status: 'Stepped Out', label: 'Stepped Out', icon: LogOutIcon },
];

interface ParticipantActionsProps {
  participant: Participant;
  onEdit: (participant: Participant) => void;
}

export function ParticipantActions({ participant, onEdit }: ParticipantActionsProps) {
  const { toast } = useToast();
  const { userAppRole, permissions } = useAuth();
  const router = useRouter();
  const [isUpdatingStatus, startStatusUpdateTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const isBusy = isUpdatingStatus || isDeleting;
  const canMarkAttendance = canPerformRosterAction(userAppRole);
  const canEdit = canPerformRosterAction(userAppRole, permissions?.canEditParticipants);
  const canDelete = canPerformRosterAction(userAppRole, permissions?.canDeleteParticipants);

  const handleMarkAttendanceClientSide = (status: AttendanceStatus) => {
    startStatusUpdateTransition(async () => {
      try {
        await setParticipantAttendance([participant.id], status, 'status', participant.day);
        toast({
          title: 'Attendance Updated',
          description: `${participant.name}'s status set to ${status}.`,
        });
        router.refresh();
      } catch (error: unknown) {
        console.error('Client-side Error marking attendance: ', error);
        toast({
          title: 'Error Updating Attendance',
          description: error instanceof Error ? error.message : 'An unknown error occurred client-side.',
          variant: 'destructive',
        });
      }
    });
  };

  const handleDeleteClientSide = () => {
    startDeleteTransition(async () => {
      try {
        await deleteRosterEntries('participants', [participant.id]);
        toast({
          title: 'Participant Deleted',
          description: `${participant.name} has been removed.`,
        });
        setIsDeleteDialogOpen(false);
        router.refresh();
      } catch (error: unknown) {
        console.error('Client-side Error deleting participant: ', error);
        toast({
          title: 'Error Deleting Participant',
          description:
            error instanceof Error
              ? error.message
              : 'An unknown error occurred while deleting participant.',
          variant: 'destructive',
        });
      }
    });
  };

  return (
    <div className="flex items-center gap-1">
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={isBusy}>
                {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
                <span className="sr-only">Open menu for {participant.name}</span>
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>Actions</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel>Actions for {participant.name}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <RosterStatusSubmenu
            triggerLabel="Mark Attendance"
            currentStatus={participant.status}
            options={PARTICIPANT_ATTENDANCE_OPTIONS}
            triggerDisabled={isBusy || !canMarkAttendance}
            itemDisabled={isBusy}
            onSelectStatus={handleMarkAttendanceClientSide}
          />
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => onEdit(participant)} disabled={isBusy || !canEdit}>
            <Edit3 className="mr-2 h-4 w-4" />
            Edit Details
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setIsDeleteDialogOpen(true)}
            className="text-destructive hover:!text-destructive focus:!text-destructive focus:!bg-destructive/10"
            disabled={isBusy || !canDelete}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete Participant
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <RosterDeleteConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title="Confirm Deletion"
        description={`Are you sure you want to permanently delete ${participant.name}? This action cannot be undone and will remove their data from the system.`}
        confirmLabel="Yes, Delete"
        isDeleting={isDeleting}
        onConfirm={handleDeleteClientSide}
      />
    </div>
  );
}
