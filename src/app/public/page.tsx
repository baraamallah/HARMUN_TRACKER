'use client';

import { useCallback, useMemo, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { LiveStatus, Pagination } from '@/components/dashboard/Workspace';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { PublicAttendanceTable } from '@/components/public/PublicAttendanceTable';
import { PublicFiltersSection } from '@/components/public/PublicFiltersSection';
import { PublicTotalsSection, PublicUnavailableNotice } from '@/components/public/PublicSummarySection';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  countDirectoryAttendance,
  derivePublicViewFlags,
  filterDirectoryRows,
  filterRowsByStatus,
  type DayFilter,
  type StatusFilter,
} from '@/components/public/public-roll-call-helpers';
import { useLiveData } from '@/hooks/use-live-data';
import { getPublicRollCall } from '@/lib/actions';
import { safePage } from '@/lib/dashboard-filters';

const DEFAULT_FILTERS = {
  search: '',
  school: 'all',
  committee: 'all',
  country: 'all',
  status: 'all' as StatusFilter,
  day: 'current' as DayFilter,
};

export default function PublicDashboardPage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const load = useCallback(
    async (signal: AbortSignal) => ({
      selection: filters.day,
      rollCall: await getPublicRollCall(filters.day, signal),
    }),
    [filters.day],
  );
  const live = useLiveData(load, 'public-roll-call');
  const view = derivePublicViewFlags(live, filters.day);

  const directory = useMemo(
    () =>
      filterDirectoryRows(view.board?.rows, {
        search: filters.search,
        school: filters.school,
        committee: filters.committee,
        country: filters.country,
      }),
    [view.board?.rows, filters.search, filters.school, filters.committee, filters.country],
  );
  const visible = filterRowsByStatus(directory, filters.status);
  const { presentCount, absentCount, otherCount } = countDirectoryAttendance(directory);
  const currentPage = safePage(page, visible.length, pageSize);
  const pageRows = visible.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function updateFilter<K extends keyof typeof DEFAULT_FILTERS>(key: K, value: (typeof DEFAULT_FILTERS)[K]) {
    setFilters((previous) => ({ ...previous, [key]: value }));
    setPage(1);
  }

  function clearFilters() {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  }

  return (
    <PublicLayout>
      <div className="flex flex-col gap-6 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Public Sheets</h1>
            <p className="text-sm text-muted-foreground sm:text-base">View attendance for the conference.</p>
          </div>
          {view.showLiveStatus && <LiveStatus state={live.state} updatedAt={live.updatedAt} onRetry={live.refresh} />}
        </div>
        {view.showError && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Unable to load attendance</AlertTitle>
            <AlertDescription>{live.error}</AlertDescription>
            <AlertAction>
              <Button variant="outline" size="sm" onClick={live.refresh}>
                <RefreshCw aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </AlertAction>
          </Alert>
        )}
        {view.setupPending && <PublicUnavailableNotice onRetry={live.refresh} />}
        {view.showInitialLoading && (
          <p role="status" className="text-sm text-muted-foreground">
            Loading Public Sheets
          </p>
        )}
        {view.showTotals && (
          <PublicTotalsSection
            day={filters.day}
            totals={view.board?.totals}
            onDayChange={(value) => setFilters((previous) => ({ ...previous, day: value }))}
          />
        )}
        {view.showNamedBoard && view.board && (
          <>
            <PublicFiltersSection
              currentDay={view.board.currentDay}
              rows={view.rows}
              loading={view.loading}
              presentCount={presentCount}
              absentCount={absentCount}
              otherCount={otherCount}
              search={filters.search}
              school={filters.school}
              committee={filters.committee}
              country={filters.country}
              status={filters.status}
              day={filters.day}
              onSearchChange={(value) => updateFilter('search', value)}
              onSchoolChange={(value) => updateFilter('school', value)}
              onCommitteeChange={(value) => updateFilter('committee', value)}
              onCountryChange={(value) => updateFilter('country', value)}
              onStatusChange={(value) => updateFilter('status', value)}
              onDayChange={(value) => updateFilter('day', value)}
              onClearFilters={clearFilters}
            />
            <PublicAttendanceTable rows={pageRows} loading={view.loading} />
            <Pagination
              page={currentPage}
              pageSize={pageSize}
              total={visible.length}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </>
        )}
      </div>
    </PublicLayout>
  );
}
