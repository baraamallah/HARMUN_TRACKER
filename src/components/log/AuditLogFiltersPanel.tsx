'use client';

import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { auditCategories, auditLevels } from '@/lib/audit-log-format';
import { AUDIT_QUICK_VIEWS, type AuditLogFilters } from './audit-log-helpers';

const LEVEL_OPTIONS: [string, string][] = [['all', 'All levels'], ...Object.entries(auditLevels)];
const CATEGORY_OPTIONS: [string, string][] = [['all', 'All categories'], ...Object.entries(auditCategories)];
const PERIOD_OPTIONS: [string, string][] = [
  ['all', 'Any time'],
  ['1', 'Last 24 hours'],
  ['7', 'Last 7 days'],
  ['30', 'Last 30 days'],
];
const LIMIT_OPTIONS: [string, string][] = ['50', '100', '250', '500'].map((value) => [value, value]);

function LogFilter({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([key, name]) => (
            <SelectItem key={key} value={key}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

interface AuditLogFiltersPanelProps {
  filters: AuditLogFilters;
  autoRefresh: boolean;
  onUpdateFilters: (next: Partial<AuditLogFilters>) => void;
  onToggleAutoRefresh: () => void;
  onResetFilters: () => void;
}

export function AuditLogFiltersPanel({
  filters,
  autoRefresh,
  onUpdateFilters,
  onToggleAutoRefresh,
  onResetFilters,
}: AuditLogFiltersPanelProps) {
  return (
    <section aria-label="Find audit entries" className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick filters">
        {AUDIT_QUICK_VIEWS.map((view) => {
          const active = filters.level === view.level && filters.category === view.category;
          return (
            <Button
              key={view.label}
              type="button"
              size="sm"
              variant={active ? 'secondary' : 'ghost'}
              aria-pressed={active}
              onClick={() => onUpdateFilters({ level: view.level, category: view.category })}
            >
              {view.label}
            </Button>
          );
        })}
      </div>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="audit-search">Search</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden="true" />
            <Input
              id="audit-search"
              type="search"
              placeholder="Message, email, action, or record ID"
              className="pl-9"
              value={filters.search}
              onChange={(event) => onUpdateFilters({ search: event.target.value })}
            />
          </div>
        </div>
        <LogFilter
          id="audit-level"
          label="Level"
          value={filters.level}
          onChange={(value) => onUpdateFilters({ level: value as AuditLogFilters['level'] })}
          options={LEVEL_OPTIONS}
        />
        <LogFilter
          id="audit-category"
          label="Category"
          value={filters.category}
          onChange={(value) => onUpdateFilters({ category: value as AuditLogFilters['category'] })}
          options={CATEGORY_OPTIONS}
        />
        <LogFilter
          id="audit-period"
          label="Date range"
          value={filters.days}
          onChange={(value) => onUpdateFilters({ days: value })}
          options={PERIOD_OPTIONS}
        />
        <LogFilter
          id="audit-limit"
          label="Maximum results"
          value={filters.limit}
          onChange={(value) => onUpdateFilters({ limit: value })}
          options={LIMIT_OPTIONS}
        />
        <div className="flex flex-wrap items-end gap-2 sm:col-span-2 xl:justify-end">
          <Button variant="outline" aria-pressed={autoRefresh} onClick={onToggleAutoRefresh}>
            Auto-refresh {autoRefresh ? 'on' : 'off'}
          </Button>
          <Button variant="ghost" onClick={onResetFilters}>
            Reset filters
          </Button>
        </div>
      </div>
    </section>
  );
}
