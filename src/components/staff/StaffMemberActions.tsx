'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { StaffMember, StaffAttendanceStatus } from '@/types';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Edit3,
  Trash2,
  MoreHorizontal,
  Coffee,
  UserCheck,
  UserX,
  Plane,
  Loader2,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { setStaffAttendance, deleteRosterEntries } from '@/lib/actions';
import { useAuth } from '@/hooks/use-auth';
import { RosterDeleteConfirmDialog } from '@/components/roster/RosterDeleteConfirmDialog';
import { RosterStatusSubmenu, type RosterStatusOption } from '@/components/roster/RosterStatusSubmenu';
import { canPerformRosterAction } from '@/components/roster/roster-helpers';

const STAFF_STATUS_OPTIONS: readonly RosterStatusOption<StaffAttendanceStatus>[] = [
  { status: 'On Duty', label: 'On Duty', icon: UserCheck },
  { status: 'Off Duty', label: 'Off Duty', icon: UserX },
  { status: 'On Break', label: 'On Break', icon: Coffee },
  { status: 'Away', label: 'Away', icon: Plane },
];

interface StaffMemberActionsProps {
  staffMember: StaffMember;
  onEdit: (staffMember: StaffMember) => void;
}

export function StaffMemberActions({ staffMember, onEdit }: StaffMemberActionsProps) {
  const { toast } = useToast();
  const { userAppRole, permissions } = useAuth();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isDeleting, startDeleteTransition] = useTransition();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const isBusy = isPending || isDeleting;
  const canChangeStatus = canPerformRosterAction(userAppRole);
  const canEdit = canPerformRosterAction(userAppRole, permissions?.canEditStaff);
  const canDelete = canPerformRosterAction(userAppRole, permissions?.canDeleteStaff);

  const handleMarkStatusClientSide = (status: StaffAttendanceStatus) => {
    startTransition(async () => {
      try {
        await setStaffAttendance([staffMember.id], status, 'status', staffMember.day);
        toast({
          title: 'Status Updated',
          description: `${staffMember.name}'s status set to ${status}.`,
        });
        router.refresh();
      } catch (error: unknown) {
        console.error('Client-side Error marking staff status: ', error);
        toast({
          title: 'Error Updating Status',
          description: error instanceof Error ? error.message : 'An unknown error occurred client-side.',
          variant: 'destructive',
        });
      }
    });
  };

  const handleDelete = () => {
    startDeleteTransition(async () => {
      try {
        await deleteRosterEntries('staff_members', [staffMember.id]);
        toast({
          title: 'Staff Member Deleted',
          description: `${staffMember.name} has been removed.`,
        });
        setIsDeleteDialogOpen(false);
        router.refresh();
      } catch (error: unknown) {
        console.error('Client-side error deleting staff member:', error);
        toast({
          title: 'Error Deleting Staff Member',
          description:
            error instanceof Error
              ? error.message
              : 'An unexpected error occurred during deletion.',
          variant: 'destructive',
        });
      }
    });
  };

  return (
    <div className="flex items-center gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={isBusy}>
            {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
            <span className="sr-only">Open menu for {staffMember.name}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Actions for {staffMember.name}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <RosterStatusSubmenu
            triggerLabel="Change Status"
            currentStatus={staffMember.status}
            options={STAFF_STATUS_OPTIONS}
            triggerDisabled={isBusy || !canChangeStatus}
            itemDisabled={isBusy}
            onSelectStatus={handleMarkStatusClientSide}
          />
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => onEdit(staffMember)} disabled={isBusy || !canEdit}>
            <Edit3 className="mr-2 h-4 w-4" />
            Edit Details
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setIsDeleteDialogOpen(true)}
            className="text-destructive hover:!text-destructive focus:!text-destructive focus:!bg-destructive/10"
            disabled={isBusy || !canDelete}
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete Staff Member
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <RosterDeleteConfirmDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title="Confirm Deletion"
        description={`Are you sure you want to permanently delete ${staffMember.name}? This action cannot be undone.`}
        confirmLabel="Yes, Delete"
        isDeleting={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
