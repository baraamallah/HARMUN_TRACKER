'use client';

import { Clock, Save, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ALL_ATTENDANCE_STATUSES_OPTIONS } from '@/lib/constants';
import type { AttendanceStatus, StaffAttendanceStatus } from '@/types';
import {
  STAFF_STATUSES,
  type ConferenceSettingsData,
  type SettingsDraft,
} from './conference-settings-helpers';

interface SettingsDefaultsFormProps {
  settings: ConferenceSettingsData;
  values: SettingsDraft;
  changedParticipant: boolean;
  changedStaff: boolean;
  changedMinutes: boolean;
  dirty: boolean;
  validMinutes: boolean;
  operation: 'save' | 'day' | null;
  error: string;
  hasConflict: boolean;
  onChange: (next: Partial<Omit<SettingsDraft, 'baseline'>>) => void;
  onDiscard: () => void;
  onReviewLatest: () => void;
  onSave: () => Promise<void>;
}

function getMinutesHelpText(validMinutes: boolean, changedMinutes: boolean, savedMinutes: number): string {
  if (!validMinutes) return 'Enter a whole number from 1 to 120.';
  if (changedMinutes) return `Saved: ${savedMinutes} minutes`;
  return '1–120 minutes';
}

export function SettingsDefaultsForm({
  settings,
  values,
  changedParticipant,
  changedStaff,
  changedMinutes,
  dirty,
  validMinutes,
  operation,
  error,
  hasConflict,
  onChange,
  onDiscard,
  onReviewLatest,
  onSave,
}: SettingsDefaultsFormProps) {
  const busy = Boolean(operation);
  const saveDisabled = !dirty || !validMinutes || busy || hasConflict;

  return (
    <form
      className="space-y-4"
      action={() => {
        void onSave();
      }}
    >
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section aria-labelledby="attendance-defaults" className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
          <div>
            <h2 id="attendance-defaults" className="flex items-center gap-2 text-base font-semibold">
              <Users className="size-4 text-muted-foreground" aria-hidden="true" /> Attendance defaults
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              These defaults apply to new roster entries on the active day.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="default-delegate-status">Participant status</Label>
              <Select
                value={values.participant}
                onValueChange={(value) => onChange({ participant: value as AttendanceStatus })}
                disabled={busy}
              >
                <SelectTrigger id="default-delegate-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ALL_ATTENDANCE_STATUSES_OPTIONS.map(({ status, label }) => (
                    <SelectItem key={status} value={status}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {changedParticipant && (
                <p className="text-xs text-muted-foreground">Saved: {settings.default_participant_status}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="default-staff-status">Staff status</Label>
              <Select
                value={values.staff}
                onValueChange={(value) => onChange({ staff: value as StaffAttendanceStatus })}
                disabled={busy}
              >
                <SelectTrigger id="default-staff-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAFF_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {changedStaff && <p className="text-xs text-muted-foreground">Saved: {settings.default_staff_status}</p>}
            </div>
          </div>
        </section>

        <section aria-labelledby="break-alerts" className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
          <div>
            <h2 id="break-alerts" className="flex items-center gap-2 text-base font-semibold">
              <Clock className="size-4 text-muted-foreground" aria-hidden="true" /> Restroom break alerts
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Notify eligible staff when a restroom break reaches this limit.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="restroom-threshold">Alert after (minutes)</Label>
            <Input
              id="restroom-threshold"
              className="max-w-36"
              type="number"
              min={1}
              max={120}
              step={1}
              inputMode="numeric"
              value={values.minutes}
              onChange={(event) => onChange({ minutes: event.target.value })}
              disabled={busy}
              aria-invalid={!validMinutes}
              aria-describedby="restroom-help"
            />
            <p id="restroom-help" className={validMinutes ? 'text-xs text-muted-foreground' : 'text-xs text-destructive'}>
              {getMinutesHelpText(validMinutes, changedMinutes, settings.restroom_alert_minutes)}
            </p>
          </div>
        </section>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {hasConflict && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
          <p className="text-sm">
            Another owner changed a setting you edited. Review the saved values before saving again.
          </p>
          <Button type="button" size="sm" variant="outline" onClick={onReviewLatest}>
            Review saved values
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
        <p className="text-sm text-muted-foreground" role="status">
          {dirty ? 'Unsaved changes' : 'All changes saved'}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={onDiscard} disabled={!dirty || busy}>
            Cancel changes
          </Button>
          <Button type="submit" disabled={saveDisabled}>
            <Save aria-hidden="true" /> {operation === 'save' ? 'Saving…' : 'Save settings'}
          </Button>
        </div>
      </div>
    </form>
  );
}
