'use client';

import { useCallback, useMemo, useState } from 'react';
import { Calendar, Search, X } from 'lucide-react';
import { LiveStatus, Pagination } from '@/components/dashboard/Workspace';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { PublicAttendanceTable } from '@/components/public/PublicAttendanceTable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLiveData } from '@/hooks/use-live-data';
import { getPublicRollCall } from '@/lib/actions';
import { ALL_ATTENDANCE_STATUSES_OPTIONS } from '@/lib/constants';
import { matchesSearch, safePage } from '@/lib/dashboard-filters';
import { isEffectivelyAbsent } from '@/lib/utils';
import type { AttendanceStatus, ConferenceDay } from '@/types';

type DayFilter = 'current' | ConferenceDay;
type StatusFilter = 'all' | 'present' | 'absent' | 'others' | AttendanceStatus;

function Filter({ id, label, value, options, onChange }: {
  id: string; label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void;
}) {
  return <div className="filter-field"><label className="filter-label" htmlFor={id}>{label}</label>
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id}><SelectValue /></SelectTrigger>
      <SelectContent>{options.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
    </Select>
  </div>;
}

const present = (status: AttendanceStatus) => status === 'Present' || status === 'Present On Account';

function directoryOptions(values: (string | undefined)[], label: string) {
  const unique = [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) => a.localeCompare(b));
  return [{ value: 'all', label }, ...unique.map(value => ({ value: `value:${value}`, label: value }))];
}

export default function PublicDashboardPage() {
  const [search, setSearch] = useState('');
  const [school, setSchool] = useState('all');
  const [committee, setCommittee] = useState('all');
  const [country, setCountry] = useState('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [day, setDay] = useState<DayFilter>('current');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const load = useCallback(async (signal: AbortSignal) => ({ selection: day, rollCall: await getPublicRollCall(day, signal) }), [day]);
  const live = useLiveData(load, 'public-roll-call');
  const result = live.data?.selection === day ? live.data : undefined;
  const board = result?.rollCall;
  const setupPending = board === null;
  const loading = !setupPending && (live.loading || (!board && live.state !== 'error'));
  const rows = board?.rows;
  const directory = useMemo(() => (rows ?? []).filter(row =>
    (school === 'all' || school === `value:${row.school}`) &&
    (committee === 'all' || committee === `value:${row.committee}`) &&
    (country === 'all' || country === `value:${row.country}`) &&
    matchesSearch([row.name, row.school, row.committee, row.country], search)
  ).sort((a, b) => a.name.localeCompare(b.name)), [rows, school, committee, country, search]);

  const visible = directory.filter(row => {
    if (status === 'all') return true;
    if (status === 'present') return present(row.status);
    if (status === 'absent') return isEffectivelyAbsent(row.status);
    if (status === 'others') return !present(row.status) && !isEffectivelyAbsent(row.status);
    return row.status === status;
  });
  const presentCount = directory.filter(row => present(row.status)).length;
  const absentCount = directory.filter(row => isEffectivelyAbsent(row.status)).length;
  const currentPage = safePage(page, visible.length, pageSize);

  function changeStatus(value: StatusFilter) { setStatus(value); setPage(1); }

  return <PublicLayout>
    <div className="flex flex-col gap-6 pb-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Public Sheets</h1>
          <p className="text-sm text-muted-foreground sm:text-base">View attendance for the conference.</p>
        </div>
        {!setupPending && <LiveStatus state={live.state} updatedAt={live.updatedAt} onRetry={live.refresh} />}
      </div>
      {!setupPending && live.error && <p role="alert" className="rounded-md border border-destructive/30 p-4 text-sm text-destructive">{live.error}</p>}
      {setupPending && (
        <section aria-labelledby="roll-call-unavailable" className="space-y-3 rounded-xl border bg-card p-4 sm:p-6">
          <h2 id="roll-call-unavailable" className="font-semibold">Public Sheets are unavailable</h2>
          <p className="text-sm text-muted-foreground">Contact the conference team for attendance information while Public Sheets are being set up.</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline"><a href="mailto:info@harmun.org">Contact HARMUN</a></Button>
            <Button type="button" variant="ghost" onClick={live.refresh}>Check again</Button>
          </div>
        </section>
      )}
      {!live.data && loading && <p role="status" className="text-sm text-muted-foreground">Loading Public Sheets</p>}
      {live.data?.rollCall?.namedRollCall === false && (
        <section aria-label="Conference attendance totals" className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 font-semibold"><Calendar className="size-4 shrink-0" aria-hidden="true" /> Attendance totals</h2>
              <p className="mt-1 text-sm text-muted-foreground">Individual attendance records are available in the staff workspace.</p>
            </div>
            <Filter id="public-summary-day" label="Attendance day" value={day} options={[
              { value: 'current', label: 'Current day' }, { value: 'day1', label: 'Day 1' }, { value: 'day2', label: 'Day 2' },
            ]} onChange={value => setDay(value as DayFilter)} />
          </div>
          <dl className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-3">
            {([ ['Present', board?.totals.present], ['Absent', board?.totals.absent], ['Other statuses', board?.totals.other] ] as const).map(([label, count]) => (
              <div key={label} className="rounded-lg border bg-background p-3">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-2xl font-semibold tabular-nums">{count ?? '—'}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {board?.namedRollCall && <section className="space-y-3 rounded-lg border bg-card p-3 shadow-sm sm:space-y-4 sm:p-4" aria-label="Public Sheets filters">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
          {board && <div className="flex items-center gap-2 text-sm font-medium"><Calendar className="h-5 w-5 text-orange-500" />
            Conference Day <strong>Day {board.currentDay === 'day1' ? '1' : '2'}</strong>
          </div>}
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            {([
              ['present', 'Present', presentCount, 'text-green-600 dark:text-green-400'],
              ['absent', 'Absent', absentCount, 'text-red-600 dark:text-red-400'],
              ['others', 'Others', directory.length - presentCount - absentCount, 'text-amber-600 dark:text-amber-400'],
            ] as const).map(([value, label, count, color]) =>
              <button key={value} type="button" onClick={() => changeStatus(value)} aria-pressed={status === value} className="rounded px-1 py-2 hover:bg-muted aria-pressed:bg-muted">
                {label} <strong className={color}>{loading ? '…' : count}</strong>
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Find a delegate</h2>
          <Button variant="ghost" size="sm" onClick={() => {
            setSearch(''); setSchool('all'); setCommittee('all'); setCountry('all'); setDay('current'); changeStatus('all');
          }}><X />Clear filters</Button>
        </div>
        <div className="relative">
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
          <Input aria-label="Search delegates" placeholder="Search delegates" value={search}
            onChange={event => { setSearch(event.target.value); setPage(1); }} className="pl-10" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Filter id="public-school" label="School" value={school} options={directoryOptions((rows ?? []).map(row => row.school), 'All schools')} onChange={value => { setSchool(value); setPage(1); }} />
          <Filter id="public-committee" label="Committee" value={committee} options={directoryOptions((rows ?? []).map(row => row.committee), 'All committees')} onChange={value => { setCommittee(value); setPage(1); }} />
          <Filter id="public-country" label="Country" value={country} options={directoryOptions((rows ?? []).map(row => row.country), 'All countries')} onChange={value => { setCountry(value); setPage(1); }} />
          <Filter id="public-status" label="Status" value={status} options={[
            { value: 'all', label: 'All statuses' }, { value: 'present', label: 'All present' }, { value: 'absent', label: 'All absent' },
            { value: 'others', label: 'Breaks & other' }, ...ALL_ATTENDANCE_STATUSES_OPTIONS.map(option => ({ value: option.status, label: option.label })),
          ]} onChange={value => changeStatus(value as StatusFilter)} />
          <Filter id="public-day" label="Attendance day" value={day} options={[
            { value: 'current', label: 'Current day' }, { value: 'day1', label: 'Day 1' }, { value: 'day2', label: 'Day 2' },
          ]} onChange={value => { setDay(value as DayFilter); setPage(1); }} />
        </div>
      </section>}
      {board?.namedRollCall && <PublicAttendanceTable rows={visible.slice((currentPage - 1) * pageSize, currentPage * pageSize)} loading={loading} />}
      {board?.namedRollCall && <Pagination page={currentPage} pageSize={pageSize} total={visible.length} onPageChange={setPage} onPageSizeChange={size => { setPageSize(size); setPage(1); }} />}
    </div>
  </PublicLayout>;
}
