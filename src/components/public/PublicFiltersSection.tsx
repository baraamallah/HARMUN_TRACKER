'use client';

import { Calendar, Search, X } from 'lucide-react';
import type { PublicRollCallEntry } from '@/lib/actions';
import type { ConferenceDay } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PublicFilterSelect } from './PublicFilterSelect';
import {
  DAY_FILTER_OPTIONS,
  directoryOptions,
  STATUS_FILTER_OPTIONS,
  type DayFilter,
  type StatusFilter,
} from './public-roll-call-helpers';

interface PublicFiltersSectionProps {
  currentDay: ConferenceDay;
  rows: PublicRollCallEntry[];
  loading: boolean;
  presentCount: number;
  absentCount: number;
  otherCount: number;
  search: string;
  school: string;
  committee: string;
  country: string;
  status: StatusFilter;
  day: DayFilter;
  onSearchChange: (value: string) => void;
  onSchoolChange: (value: string) => void;
  onCommitteeChange: (value: string) => void;
  onCountryChange: (value: string) => void;
  onStatusChange: (value: StatusFilter) => void;
  onDayChange: (value: DayFilter) => void;
  onClearFilters: () => void;
}

export function PublicFiltersSection({
  currentDay,
  rows,
  loading,
  presentCount,
  absentCount,
  otherCount,
  search,
  school,
  committee,
  country,
  status,
  day,
  onSearchChange,
  onSchoolChange,
  onCommitteeChange,
  onCountryChange,
  onStatusChange,
  onDayChange,
  onClearFilters,
}: PublicFiltersSectionProps) {
  const quickCounts = [
    ['present', 'Present', presentCount, 'text-green-600 dark:text-green-400'],
    ['absent', 'Absent', absentCount, 'text-red-600 dark:text-red-400'],
    ['others', 'Others', otherCount, 'text-amber-600 dark:text-amber-400'],
  ] as const;

  return (
    <section
      className="space-y-3 rounded-lg border bg-card p-3 shadow-sm sm:space-y-4 sm:p-4"
      aria-label="Public Sheets filters"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Calendar className="h-5 w-5 text-orange-500" />
          Conference Day <strong>Day {currentDay === 'day1' ? '1' : '2'}</strong>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          {quickCounts.map(([value, label, count, color]) => (
            <button
              key={value}
              type="button"
              onClick={() => onStatusChange(value)}
              aria-pressed={status === value}
              className="rounded px-1 py-2 hover:bg-muted aria-pressed:bg-muted"
            >
              {label} <strong className={color}>{loading ? '…' : count}</strong>
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">Find a delegate</h2>
        <Button variant="ghost" size="sm" onClick={onClearFilters}>
          <X />
          Clear filters
        </Button>
      </div>
      <div className="relative">
        <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
        <Input
          aria-label="Search delegates"
          placeholder="Search delegates"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          className="pl-10"
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <PublicFilterSelect
          id="public-school"
          label="School"
          value={school}
          options={directoryOptions(rows.map((row) => row.school), 'All schools')}
          onChange={onSchoolChange}
        />
        <PublicFilterSelect
          id="public-committee"
          label="Committee"
          value={committee}
          options={directoryOptions(rows.map((row) => row.committee), 'All committees')}
          onChange={onCommitteeChange}
        />
        <PublicFilterSelect
          id="public-country"
          label="Country"
          value={country}
          options={directoryOptions(rows.map((row) => row.country), 'All countries')}
          onChange={onCountryChange}
        />
        <PublicFilterSelect
          id="public-status"
          label="Status"
          value={status}
          options={STATUS_FILTER_OPTIONS}
          onChange={(value) => onStatusChange(value as StatusFilter)}
        />
        <PublicFilterSelect
          id="public-day"
          label="Attendance day"
          value={day}
          options={DAY_FILTER_OPTIONS}
          onChange={(value) => onDayChange(value as DayFilter)}
        />
      </div>
    </section>
  );
}
