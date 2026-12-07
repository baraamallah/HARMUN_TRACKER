'use client';

import type { RefObject } from 'react';
import { CalendarDays } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import type { ConferenceDay } from '@/types';
import { DAY_LABELS, type DaySwitch } from './conference-settings-helpers';

interface ActiveDaySectionProps {
  currentDay?: ConferenceDay;
  operation: 'save' | 'day' | null;
  pendingDay?: DaySwitch;
  dayError: string;
  dayButtonRef: RefObject<HTMLButtonElement | null>;
  onRequestSwitch: (nextSwitch: DaySwitch) => void;
  onDismissSwitch: () => void;
  onConfirmSwitch: () => void;
}

export function ActiveDaySection({
  currentDay,
  operation,
  pendingDay,
  dayError,
  dayButtonRef,
  onRequestSwitch,
  onDismissSwitch,
  onConfirmSwitch,
}: ActiveDaySectionProps) {
  const nextDay: ConferenceDay = currentDay === 'day1' ? 'day2' : 'day1';

  return (
    <>
      {currentDay && (
        <section
          aria-labelledby="active-day-heading"
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/25 bg-card p-4 sm:p-5"
        >
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
              <CalendarDays className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="active-day-heading" className="text-base font-semibold">
                Active conference day
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {DAY_LABELS[currentDay]} is active for check-in and Public Sheets.
              </p>
            </div>
          </div>
          <Button
            ref={dayButtonRef}
            variant="outline"
            disabled={Boolean(operation)}
            onClick={() => onRequestSwitch({ from: currentDay, to: nextDay })}
          >
            Switch to {DAY_LABELS[nextDay]}
          </Button>
        </section>
      )}

      <AlertDialog
        open={Boolean(pendingDay)}
        onOpenChange={(open) => {
          if (!open) onDismissSwitch();
        }}
      >
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            dayButtonRef.current?.focus();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              Switch to {pendingDay ? DAY_LABELS[pendingDay.to] : 'the other day'}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This changes the active day for participant and staff check-in and Public Sheets. Attendance for both days
              stays saved.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {dayError && (
            <p role="alert" className="text-sm text-destructive">
              {dayError}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={operation === 'day'}>Cancel</AlertDialogCancel>
            <Button onClick={onConfirmSwitch} disabled={operation === 'day' || Boolean(dayError)}>
              {operation === 'day' ? 'Switching…' : 'Switch day'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
