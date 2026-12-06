'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, Clock, Save, Users } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/Workspace';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/use-auth';
import { useLiveData } from '@/hooks/use-live-data';
import { useToast } from '@/hooks/use-toast';
import { getConferenceSettings, switchConferenceDayAction, updateConferenceSettings } from '@/lib/actions';
import { ALL_ATTENDANCE_STATUSES_OPTIONS } from '@/lib/constants';
import type { AttendanceStatus, ConferenceDay, StaffAttendanceStatus } from '@/types';

type Settings = Awaited<ReturnType<typeof getConferenceSettings>>;
type Draft = {
  baseline: Settings;
  participant: AttendanceStatus;
  staff: StaffAttendanceStatus;
  minutes: string;
};
type DaySwitch = { from: ConferenceDay; to: ConferenceDay };

const dayLabel: Record<ConferenceDay, string> = { day1: 'Day 1', day2: 'Day 2' };
const staffStatuses: StaffAttendanceStatus[] = ['On Duty', 'Off Duty', 'On Break', 'Away'];

function toDraft(settings: Settings): Draft {
  return { baseline: settings, participant: settings.default_participant_status, staff: settings.default_staff_status, minutes: String(settings.restroom_alert_minutes) };
}

export default function SystemSettingsPage() {
  const { authSessionLoading, userAppRole, loggedInUser } = useAuth();
  if (authSessionLoading) return <p role="status" className="text-sm text-muted-foreground">Checking workspace access?</p>;
  if (userAppRole !== 'owner') return <PageHeader title="Owner access required" description="Only the conference owner can change system settings." />;
  return <ConferenceSettings key={loggedInUser?.id} />;
}

function ConferenceSettings() {
  const live = useLiveData(getConferenceSettings, 'workspace');
  const { toast } = useToast();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [operation, setOperation] = useState<'save' | 'day' | null>(null);
  const [pendingDay, setPendingDay] = useState<DaySwitch>();
  const [error, setError] = useState('');
  const [dayError, setDayError] = useState('');
  const [conflict, setConflict] = useState<Settings>();
  const pending = useRef(false);
  const dayButton = useRef<HTMLButtonElement>(null);

  const settings = live.data;
  const values = draft ?? (settings ? toDraft(settings) : null);
  const changedParticipant = Boolean(values && values.participant !== values.baseline.default_participant_status);
  const changedStaff = Boolean(values && values.staff !== values.baseline.default_staff_status);
  const changedMinutes = Boolean(values && values.minutes !== String(values.baseline.restroom_alert_minutes));
  const dirty = changedParticipant || changedStaff || changedMinutes;
  const minutesNumber = Number(values?.minutes);
  const validMinutes = /^\d+$/.test(values?.minutes ?? '') && minutesNumber >= 1 && minutesNumber <= 120;

  function change(next: Partial<Omit<Draft, 'baseline'>>) {
    if (!settings || pending.current) return;
    setDraft(current => ({ ...(current ?? toDraft(settings)), ...next }));
    setError('');
  }

  function discard() {
    setDraft(null);
    setConflict(undefined);
    setError('');
    live.refresh();
  }

  async function save() {
    if (!values || !dirty || !validMinutes || pending.current || conflict) return;
    pending.current = true;
    setOperation('save');
    setError('');
    try {
      const latest = await getConferenceSettings();
      const settingsConflict =
        (changedParticipant && latest.default_participant_status !== values.baseline.default_participant_status && latest.default_participant_status !== values.participant) ||
        (changedStaff && latest.default_staff_status !== values.baseline.default_staff_status && latest.default_staff_status !== values.staff) ||
        (changedMinutes && latest.restroom_alert_minutes !== values.baseline.restroom_alert_minutes && latest.restroom_alert_minutes !== minutesNumber);
      if (settingsConflict) {
        setConflict(latest);
        live.refresh();
        return;
      }

      await updateConferenceSettings({
        ...(changedParticipant && { p_participant_status: values.participant }),
        ...(changedStaff && { p_staff_status: values.staff }),
        ...(changedMinutes && { p_restroom_minutes: minutesNumber }),
      });
      setDraft(null);
      live.refresh();
      toast({ title: 'Conference settings saved' });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save settings. Try again.');
    } finally {
      pending.current = false;
      setOperation(null);
    }
  }

  function reviewLatest() {
    if (!conflict || !values) return;
    setDraft({
      ...toDraft(conflict),
      ...(changedParticipant && { participant: values.participant }),
      ...(changedStaff && { staff: values.staff }),
      ...(changedMinutes && { minutes: values.minutes }),
    });
    setConflict(undefined);
  }

  async function switchDay() {
    if (!pendingDay || pending.current) return;
    pending.current = true;
    setOperation('day');
    setDayError('');
    try {
      const result = await switchConferenceDayAction(pendingDay.to, pendingDay.from);
      setPendingDay(undefined);
      live.refresh();
      toast({ title: `${dayLabel[pendingDay.to]} is now active`, description: result.message });
    } catch (failure) {
      const staleDay = failure instanceof Error && 'code' in failure && failure.code === '40001';
      live.refresh();
      setDayError(staleDay ? 'The active day changed. Close this dialog and review the current day before trying again.'
        : failure instanceof Error ? failure.message : 'Could not switch the conference day.');
    } finally {
      pending.current = false;
      setOperation(null);
    }
  }

  return <div className="space-y-5">
    <Link href="/superior-admin" className="inline-flex text-sm font-medium text-muted-foreground hover:text-primary hover:underline">? Administration</Link>
    <PageHeader title="Conference settings" description="Manage the active day, attendance defaults, and overdue break alerts." />
    {live.error && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-4">
      <p role="alert" className="text-sm text-muted-foreground">{settings ? 'Settings updates interrupted. Saved values can be refreshed.' : 'Could not load conference settings.'}</p>
      <Button size="sm" variant="outline" onClick={live.refresh}>Retry</Button>
    </div>}
    {live.loading && <p role="status" className="text-sm text-muted-foreground">Loading conference settings?</p>}

    {settings && values && <>
      <section aria-labelledby="active-day-heading" className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/25 bg-card p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground"><CalendarDays className="size-4" aria-hidden="true" /></span>
          <div>
            <h2 id="active-day-heading" className="text-base font-semibold">Active conference day</h2>
            <p className="mt-1 text-sm text-muted-foreground">{dayLabel[settings.current_day]} is active for check-in and Public Sheets.</p>
          </div>
        </div>
        <Button ref={dayButton} variant="outline" disabled={Boolean(operation)} onClick={() => {
          setDayError('');
          setPendingDay({ from: settings.current_day, to: settings.current_day === 'day1' ? 'day2' : 'day1' });
        }}>Switch to {settings.current_day === 'day1' ? 'Day 2' : 'Day 1'}</Button>
      </section>

      <form className="space-y-4" onSubmit={event => { event.preventDefault(); void save(); }}>
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section aria-labelledby="attendance-defaults" className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
            <div>
              <h2 id="attendance-defaults" className="flex items-center gap-2 text-base font-semibold"><Users className="size-4 text-muted-foreground" aria-hidden="true" /> Attendance defaults</h2>
              <p className="mt-1 text-sm text-muted-foreground">These defaults apply to new roster entries on the active day.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="default-delegate-status">Participant status</Label>
                <Select value={values.participant} onValueChange={value => change({ participant: value as AttendanceStatus })} disabled={Boolean(operation)}>
                  <SelectTrigger id="default-delegate-status"><SelectValue /></SelectTrigger>
                  <SelectContent>{ALL_ATTENDANCE_STATUSES_OPTIONS.map(({ status, label }) => <SelectItem key={status} value={status}>{label}</SelectItem>)}</SelectContent>
                </Select>
                {changedParticipant && <p className="text-xs text-muted-foreground">Saved: {settings.default_participant_status}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="default-staff-status">Staff status</Label>
                <Select value={values.staff} onValueChange={value => change({ staff: value as StaffAttendanceStatus })} disabled={Boolean(operation)}>
                  <SelectTrigger id="default-staff-status"><SelectValue /></SelectTrigger>
                  <SelectContent>{staffStatuses.map(status => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent>
                </Select>
                {changedStaff && <p className="text-xs text-muted-foreground">Saved: {settings.default_staff_status}</p>}
              </div>
            </div>
          </section>
          <section aria-labelledby="break-alerts" className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
            <div>
              <h2 id="break-alerts" className="flex items-center gap-2 text-base font-semibold"><Clock className="size-4 text-muted-foreground" aria-hidden="true" /> Restroom break alerts</h2>
              <p className="mt-1 text-sm text-muted-foreground">Notify eligible staff when a restroom break reaches this limit.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="restroom-threshold">Alert after (minutes)</Label>
              <Input id="restroom-threshold" className="max-w-36" type="number" min={1} max={120} step={1} inputMode="numeric"
                value={values.minutes} onChange={event => change({ minutes: event.target.value })} disabled={Boolean(operation)}
                aria-invalid={!validMinutes} aria-describedby="restroom-help" />
              <p id="restroom-help" className={validMinutes ? 'text-xs text-muted-foreground' : 'text-xs text-destructive'}>
                {!validMinutes ? 'Enter a whole number from 1 to 120.' : changedMinutes ? `Saved: ${settings.restroom_alert_minutes} minutes` : '1?120 minutes'}
              </p>
            </div>
          </section>
        </div>

        {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        {conflict && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
          <p className="text-sm">Another owner changed a setting you edited. Review the saved values before saving again.</p>
          <Button type="button" size="sm" variant="outline" onClick={reviewLatest}>Review saved values</Button>
        </div>}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground" role="status">{dirty ? 'Unsaved changes' : 'All changes saved'}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={discard} disabled={!dirty || Boolean(operation)}>Cancel changes</Button>
            <Button type="submit" disabled={!dirty || !validMinutes || Boolean(operation) || Boolean(conflict)}>
              <Save aria-hidden="true" /> {operation === 'save' ? 'Saving?' : 'Save settings'}
            </Button>
          </div>
        </div>
      </form>
    </>}

    <AlertDialog open={Boolean(pendingDay)} onOpenChange={open => { if (!open && !pending.current) setPendingDay(undefined); }}>
      <AlertDialogContent onCloseAutoFocus={event => { event.preventDefault(); dayButton.current?.focus(); }}>
        <AlertDialogHeader>
          <AlertDialogTitle>Switch to {pendingDay ? dayLabel[pendingDay.to] : 'the other day'}?</AlertDialogTitle>
          <AlertDialogDescription>This changes the active day for participant and staff check-in and Public Sheets. Attendance for both days stays saved.</AlertDialogDescription>
        </AlertDialogHeader>
        {dayError && <p role="alert" className="text-sm text-destructive">{dayError}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={operation === 'day'}>Cancel</AlertDialogCancel>
          <Button onClick={switchDay} disabled={operation === 'day' || Boolean(dayError)}>{operation === 'day' ? 'Switching?' : 'Switch day'}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}
