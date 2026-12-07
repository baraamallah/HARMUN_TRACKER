'use client';

import * as React from 'react';
import { Loader2, CheckCircle, ListRestart, LogOutIcon, History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Logo } from '@/components/shared/Logo';
import type { Participant, AttendanceStatus } from '@/types';
import { cn } from '@/lib/utils';
import {
  PARTICIPANT_CHECKIN_STATUS_OPTIONS,
  formatCheckinTimestamp,
  getParticipantCardBorderColor,
  getParticipantStatusBadgeClass,
} from './checkin-config';
import {
  CheckinInlineError,
  CheckinRecordFooter,
  CheckinStatusDropdown,
} from './CheckinRecordControls';

function ParticipantResetDialog({
  open,
  participantName,
  dayNumber,
  isPending,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  participantName: string;
  dayNumber: number;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm Attendance Reset</AlertDialogTitle>
          <AlertDialogDescription>
            Reset Day {dayNumber} attendance for {participantName}? They will be marked Absent and
            their check-in time for this day will be cleared.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isPending}
            className="bg-destructive hover:bg-destructive/90"
          >
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Yes, Reset Attendance
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ParticipantCheckinCard({
  participant,
  recordId,
  pageError,
  isPending,
  canResetAndViewProfile,
  isResetConfirmationOpen,
  onResetConfirmationChange,
  onStatusUpdate,
  onResetAttendance,
  onRefresh,
  onLookupAnother,
}: {
  participant: Participant;
  recordId: string | null;
  pageError: string | null;
  isPending: boolean;
  canResetAndViewProfile: boolean;
  isResetConfirmationOpen: boolean;
  onResetConfirmationChange: (open: boolean) => void;
  onStatusUpdate: (status: AttendanceStatus, isCheckIn?: boolean) => void;
  onResetAttendance: () => void;
  onRefresh: () => void;
  onLookupAnother: () => void;
}) {
  const dayNumber = participant.day === 'day2' ? 2 : 1;
  const cardBorderColor = getParticipantCardBorderColor(participant.status);
  const profileHref = recordId && canResetAndViewProfile ? `/participants/${recordId}` : null;

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center bg-muted p-3 sm:p-4">
      <Card className={cn('w-full max-w-lg shadow-sm border-t-4 transition-colors duration-300', cardBorderColor)}>
        <CardHeader className="items-center text-center pt-6 sm:pt-8 px-4">
          <div className="mb-3 sm:mb-4">
            <Logo size="md" />
          </div>
          <Avatar
            className="h-24 w-24 sm:h-28 sm:w-28 mb-3 sm:mb-4 border-4"
            style={{ borderColor: 'hsl(var(--primary))' }}
          >
            <AvatarImage src={participant.imageUrl} alt={participant.name} data-ai-hint="person avatar large" />
            <AvatarFallback className="text-3xl sm:text-4xl">
              {participant.name.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <CardTitle className="text-2xl sm:text-3xl font-bold tracking-tight">
            {participant.name}
          </CardTitle>
          <CardDescription className="text-base sm:text-lg text-muted-foreground px-2">
            {participant.school} &bull; {participant.committee}
          </CardDescription>
          <div className="mt-3 sm:mt-4">
            <Badge
              variant="outline"
              className={cn(
                'text-base sm:text-lg px-3 sm:px-4 py-1.5 sm:py-2 rounded-md font-semibold',
                getParticipantStatusBadgeClass(participant.status),
              )}
            >
              Day {dayNumber} · {participant.status}
            </Badge>
          </div>
          {participant.attended && participant.checkInTime ? (
            <p className="text-xs sm:text-sm text-green-600 dark:text-green-400 mt-2 font-medium flex items-center justify-center">
              <CheckCircle className="mr-1.5 sm:mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4" /> Checked In:{' '}
              {formatCheckinTimestamp(participant.checkInTime, 'PPpp', 'Previously')}
            </p>
          ) : null}
          {participant.updatedAt ? (
            <p className="text-xs text-muted-foreground mt-1 flex items-center justify-center">
              <History className="mr-1 sm:mr-1.5 h-3 w-3" /> Last Update:{' '}
              {formatCheckinTimestamp(participant.updatedAt, 'PPpp', 'N/A')}
            </p>
          ) : null}
        </CardHeader>
        <CardContent className="flex flex-col items-center space-y-3 text-center py-4 sm:py-6 px-4 sm:px-6">
          <CheckinInlineError message={pageError} />
          <Button
            onClick={() => onStatusUpdate('Present', true)}
            disabled={isPending || Boolean(participant.checkInTime)}
            className="w-full bg-green-500 hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-700 text-white text-md py-5"
            size="lg"
          >
            {isPending ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <CheckCircle className="mr-2 h-5 w-5" />
            )}
            Check In (Mark Present)
          </Button>
          <Button
            onClick={() => onStatusUpdate('Absent')}
            disabled={isPending || participant.status === 'Absent'}
            variant="destructive"
            className="w-full text-md py-5"
            size="lg"
          >
            {isPending ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <LogOutIcon className="mr-2 h-5 w-5" />
            )}
            Check Out (Mark as Absent)
          </Button>
          <CheckinStatusDropdown
            currentStatus={participant.status}
            options={PARTICIPANT_CHECKIN_STATUS_OPTIONS}
            isPending={isPending}
            triggerLabel="Update Other Status..."
            triggerVariant="outline"
            onSelectStatus={(status) => onStatusUpdate(status)}
          />
          {canResetAndViewProfile ? (
            <Button
              onClick={() => onResetConfirmationChange(true)}
              disabled={isPending}
              variant="ghost"
              className="w-full text-destructive"
            >
              <ListRestart className="mr-2 h-4 w-4" />
              Reset today’s attendance
            </Button>
          ) : null}
        </CardContent>
        <CheckinRecordFooter
          isPending={isPending}
          refreshLabel="Refresh Participant Data"
          lookupAnotherLabel="Lookup Another Participant"
          dashboardHref="/"
          dashboardLabel="Dashboard"
          profileHref={profileHref}
          navContainerClassName="grid w-full gap-2 min-[400px]:grid-cols-2"
          onRefresh={onRefresh}
          onLookupAnother={onLookupAnother}
        />
      </Card>
      <ParticipantResetDialog
        open={isResetConfirmationOpen}
        participantName={participant.name}
        dayNumber={dayNumber}
        isPending={isPending}
        onOpenChange={onResetConfirmationChange}
        onConfirm={onResetAttendance}
      />
    </div>
  );
}
