'use client';

import { AlertTriangle, Calendar, Mail, RefreshCw } from 'lucide-react';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { PublicFilterSelect } from './PublicFilterSelect';
import { DAY_FILTER_OPTIONS, type DayFilter } from './public-roll-call-helpers';

export function PublicUnavailableNotice({ onRetry }: { onRetry: () => void }) {
  return (
    <Alert variant="warning" role="status" className="p-4 sm:p-5">
      <AlertTriangle aria-hidden="true" />
      <AlertTitle id="roll-call-unavailable">Public Sheets are unavailable</AlertTitle>
      <AlertDescription>
        Contact the conference team for attendance information while Public Sheets are being set up.
      </AlertDescription>
      <AlertAction>
        <Button asChild variant="outline" size="sm">
          <a href="mailto:info@harmun.org">
            <Mail aria-hidden="true" />
            <span>Contact HARMUN</span>
          </a>
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onRetry}>
          <RefreshCw aria-hidden="true" />
          <span>Check again</span>
        </Button>
      </AlertAction>
    </Alert>
  );
}

export function PublicTotalsSection({
  day,
  totals,
  onDayChange,
}: {
  day: DayFilter;
  totals?: { present: number; absent: number; other: number };
  onDayChange: (day: DayFilter) => void;
}) {
  const items = [
    ['Present', totals?.present],
    ['Absent', totals?.absent],
    ['Other statuses', totals?.other],
  ] as const;

  return (
    <section aria-label="Conference attendance totals" className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <Calendar className="size-4 shrink-0" aria-hidden="true" /> Attendance totals
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Individual attendance records are available in the staff workspace.
          </p>
        </div>
        <PublicFilterSelect
          id="public-summary-day"
          label="Attendance day"
          value={day}
          options={DAY_FILTER_OPTIONS}
          onChange={(value) => onDayChange(value as DayFilter)}
        />
      </div>
      <dl className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-3">
        {items.map(([label, count]) => (
          <div key={label} className="rounded-lg border bg-background p-3">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums">{count ?? '—'}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
