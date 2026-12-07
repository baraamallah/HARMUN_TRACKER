'use client';

import * as React from 'react';
import { Loader2, UserCheck, UserX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Logo } from '@/components/shared/Logo';
import { StaffMemberStatusBadge } from '@/components/staff/StaffMemberStatusBadge';
import type { StaffMember, StaffAttendanceStatus } from '@/types';
import { cn } from '@/lib/utils';
import {
  STAFF_CHECKIN_OTHER_STATUS_OPTIONS,
  formatCheckinTimestamp,
  getStaffCardBorderColor,
} from './checkin-config';
import {
  CheckinInlineError,
  CheckinRecordFooter,
  CheckinStatusDropdown,
} from './CheckinRecordControls';

export function StaffCheckinCard({
  staffMember,
  recordId,
  pageError,
  isPending,
  onStatusUpdate,
  onRefresh,
  onLookupAnother,
}: {
  staffMember: StaffMember;
  recordId: string | null;
  pageError: string | null;
  isPending: boolean;
  onStatusUpdate: (status: StaffAttendanceStatus, checkIn?: boolean) => void;
  onRefresh: () => void;
  onLookupAnother: () => void;
}) {
  const cardBorderColor = getStaffCardBorderColor(staffMember.status);
  const dayNumber = staffMember.day === 'day2' ? 2 : 1;
  const profileHref = recordId ? `/staff/${recordId}` : null;

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center bg-transparent py-6">
      <Card className={cn('w-full max-w-lg shadow-sm border-t-4 transition-colors duration-300', cardBorderColor)}>
        <CardHeader className="items-center text-center pt-8">
          <div className="mb-4">
            <Logo size="lg" />
          </div>
          <Avatar
            className="h-28 w-28 mb-4 border-4"
            style={{ borderColor: 'hsl(var(--primary))' }}
          >
            <AvatarImage src={staffMember.imageUrl} alt={staffMember.name} data-ai-hint="person avatar large" />
            <AvatarFallback className="text-4xl">
              {staffMember.name.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <CardTitle className="text-3xl font-bold tracking-tight">{staffMember.name}</CardTitle>
          <CardDescription className="text-lg text-muted-foreground">
            {staffMember.role} {staffMember.team ? `• ${staffMember.team}` : ''}
          </CardDescription>
          <div className="mt-4">
            <StaffMemberStatusBadge status={staffMember.status} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Conference day {dayNumber}</p>
          {staffMember.checkInTime ? (
            <p className="text-xs text-muted-foreground">
              Checked in {formatCheckinTimestamp(staffMember.checkInTime, 'p', 'Previously')}
            </p>
          ) : null}
          {staffMember.updatedAt ? (
            <p className="text-xs text-muted-foreground mt-2">
              Last Status Update: {formatCheckinTimestamp(staffMember.updatedAt, 'PPpp', 'N/A')}
            </p>
          ) : null}
        </CardHeader>
        <CardContent className="flex flex-col items-center space-y-3 text-center py-6 px-6">
          <CheckinInlineError message={pageError} />
          <Button
            onClick={() => onStatusUpdate('On Duty', !staffMember.checkInTime)}
            disabled={isPending || (Boolean(staffMember.checkInTime) && staffMember.status === 'On Duty')}
            className="w-full bg-green-500 hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-700 text-white text-md py-5"
            size="lg"
          >
            {isPending ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <UserCheck className="mr-2 h-5 w-5" />
            )}
            {staffMember.checkInTime ? 'Set to On Duty' : 'Check in'}
          </Button>
          <Button
            onClick={() => onStatusUpdate('Off Duty')}
            disabled={isPending || staffMember.status === 'Off Duty'}
            variant="outline"
            className="w-full text-md py-5"
            size="lg"
          >
            {isPending ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            ) : (
              <UserX className="mr-2 h-5 w-5" />
            )}
            Set to Off Duty
          </Button>
          <CheckinStatusDropdown
            currentStatus={staffMember.status}
            options={STAFF_CHECKIN_OTHER_STATUS_OPTIONS}
            isPending={isPending}
            triggerLabel="Other Statuses..."
            triggerVariant="secondary"
            onSelectStatus={(status) => onStatusUpdate(status)}
          />
        </CardContent>
        <CheckinRecordFooter
          isPending={isPending}
          refreshLabel="Refresh Staff Data"
          lookupAnotherLabel="Lookup Another Staff Member"
          dashboardHref="/staff"
          dashboardLabel="Staff Dashboard"
          profileHref={profileHref}
          navContainerClassName="flex w-full gap-2"
          onRefresh={onRefresh}
          onLookupAnother={onLookupAnother}
        />
      </Card>
    </div>
  );
}
