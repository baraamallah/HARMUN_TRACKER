'use client';

import type * as React from 'react';
import { CheckCircle, XCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { ALL_ATTENDANCE_STATUSES_OPTIONS } from '@/lib/constants';
import type { Participant, AttendanceStatus } from '@/types';
import { ElapsedLabel } from './ElapsedLabel';

const STATUS_ICON_BY_STATUS = new Map<AttendanceStatus, React.ElementType>(
  ALL_ATTENDANCE_STATUSES_OPTIONS.map((opt) => [opt.status, opt.icon]),
);

function getStatusBadgeVariant(status: AttendanceStatus): 'default' | 'destructive' | 'secondary' {
  if (status === 'Present') return 'default';
  if (status === 'Absent') return 'destructive';
  return 'secondary';
}

function RestroomIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="9" cy="5" r="1" />
      <circle cx="15" cy="5" r="1" />
      <path d="M7 8h4l-1 6H8L7 8Z" />
      <path d="M13 8h2l1.5 3.5L18 8" />
      <path d="M16.5 11.5V20" />
      <path d="M9 14v6" />
      <path d="M11 14v6" />
    </svg>
  );
}

export function ParticipantSessionRow({
  participant,
  isSelected,
  isOverdue,
  isBulkUpdating,
  onToggleSelect,
  onUpdateStatus,
  onToggleRestroom,
}: {
  participant: Participant;
  isSelected: boolean;
  isOverdue: boolean;
  isBulkUpdating: boolean;
  onToggleSelect: (id: string) => void;
  onUpdateStatus: (id: string, status: AttendanceStatus) => void;
  onToggleRestroom: (participant: Participant) => void;
}) {
  const isInRestroom = participant.status === 'Restroom Break';
  const StatusIcon = STATUS_ICON_BY_STATUS.get(participant.status);
  const statusLabel = isInRestroom ? 'Toilet' : participant.status;

  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-center justify-between p-2 sm:p-3 rounded-xl border transition-[background-color,border-color,box-shadow] hover:shadow-md',
        isSelected ? 'bg-primary/10 border-primary/40' : 'bg-card border-border',
        isOverdue ? 'border-amber-500 shadow-amber-500/10 bg-amber-50/50 dark:bg-amber-900/10' : '',
      )}
    >
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 mb-2 sm:mb-0">
        <Checkbox
          className="h-5 w-5"
          checked={isSelected}
          onCheckedChange={() => onToggleSelect(participant.id)}
          aria-label={`Select ${participant.name}`}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span
              className={cn(
                'font-black text-sm sm:text-lg tracking-tight [overflow-wrap:anywhere]',
                isOverdue ? 'text-amber-800 dark:text-amber-200' : '',
              )}
            >
              {participant.name}
            </span>
            {isInRestroom ? (
              <div
                className={cn(
                  'flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-bold ring-1 transition-colors',
                  isOverdue
                    ? 'bg-red-500/20 text-red-700 dark:text-red-400 ring-red-500/30 animate-pulse'
                    : 'bg-amber-500/20 text-amber-700 dark:text-amber-300 ring-amber-500/30',
                )}
              >
                <Clock className="h-3 w-3" />
                <ElapsedLabel startTime={participant.restroomBreakStartTime} />
              </div>
            ) : null}
          </div>
          <p className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            {participant.school}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 sm:max-w-[50%] border-t sm:border-0 pt-2 sm:pt-0">
        <Badge
          variant={getStatusBadgeVariant(participant.status)}
          className="flex items-center gap-1 text-[10px] sm:text-xs px-2 py-0 h-6"
        >
          {StatusIcon ? <StatusIcon className="h-4 w-4" /> : null}
          {statusLabel}
        </Badge>

        <div className="flex items-center gap-1.5">
          <Button
            variant={participant.status === 'Present' ? 'default' : 'outline'}
            size="sm"
            className="h-9 w-9 p-0 rounded-xl"
            aria-label={`Mark ${participant.name} Present`}
            onClick={() => onUpdateStatus(participant.id, 'Present')}
            disabled={isBulkUpdating}
          >
            <CheckCircle className="h-5 w-5" />
          </Button>
          <Button
            variant={participant.status === 'Absent' ? 'destructive' : 'outline'}
            size="sm"
            className="h-9 w-9 p-0 rounded-xl"
            aria-label={`Mark ${participant.name} Absent`}
            onClick={() => onUpdateStatus(participant.id, 'Absent')}
            disabled={isBulkUpdating}
          >
            <XCircle className="h-5 w-5" />
          </Button>
          <Button
            variant={isInRestroom ? 'secondary' : 'outline'}
            size="sm"
            className={cn(
              'h-9 w-9 p-0 rounded-xl',
              isInRestroom
                ? 'bg-amber-500/20 border-amber-500 text-amber-700 dark:text-amber-300'
                : '',
            )}
            aria-label={
              isInRestroom
                ? `End restroom break for ${participant.name}`
                : `Start restroom break for ${participant.name}`
            }
            onClick={() => onToggleRestroom(participant)}
            disabled={isBulkUpdating}
          >
            <RestroomIcon className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
