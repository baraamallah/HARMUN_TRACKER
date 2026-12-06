'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronLeft, ChevronRight, Download, RefreshCw, Search } from 'lucide-react';
import { AuditLogRetention } from '@/components/dashboard/AuditLogRetention';
import { PageHeader } from '@/components/dashboard/Workspace';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/use-auth';
import { useDebounce } from '@/hooks/use-debounce';
import { auditCategories, auditLevels, auditLogsCsv } from '@/lib/audit-log-format';
import { safePage } from '@/lib/dashboard-filters';
import { logger, logUserAction } from '@/lib/logging';
import { cn } from '@/lib/utils';
import type { LogCategory, LogLevel, SystemLog } from '@/types';

const pageSize = 20;
const defaultFilters = { search: '', level: 'all', category: 'all', days: 'all', limit: '100' } as const;
type Filters = { search: string; level: LogLevel | 'all'; category: LogCategory | 'all'; days: string; limit: string };
type Snapshot = { filters: Filters; logs: SystemLog[]; updatedAt: number; failed: boolean };
const views = [
  { label: 'All activity', level: 'all', category: 'all' },
  { label: 'Errors', level: 'error', category: 'all' },
  { label: 'System events', level: 'all', category: 'system_event' },
  { label: 'Security', level: 'all', category: 'security' },
] as const;

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const levelTone: Record<LogLevel, string> = {
  error: 'border-destructive/30 bg-destructive/10 text-destructive dark:text-red-300',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200',
  info: 'bg-muted text-foreground',
  debug: 'text-muted-foreground',
};

export default function LogPage() {
  const { userAppRole, permissions, authSessionLoading, loggedInUser } = useAuth();
  if (authSessionLoading) return <p role="status" className="text-sm text-muted-foreground">Opening activity log…</p>;
  if (userAppRole !== 'owner' && !(userAppRole === 'admin' && permissions?.canAccessLogs)) {
    return <section className="max-w-xl space-y-5 rounded-xl border bg-card p-6">
      <PageHeader title="Activity log access required" description="Ask the conference owner to grant your account log access." />
      <Button asChild variant="outline"><Link href="/">Return to attendance</Link></Button>
    </section>;
  }
  return <AuditLog key={loggedInUser?.id} isOwner={userAppRole === 'owner'} />;
}

function AuditLog({ isOwner }: { isOwner: boolean }) {
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [page, setPage] = useState(1);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [revision, setRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [loading, setLoading] = useState(false);
  const search = useDebounce(filters.search.trim(), 250);
  const { level, category, days, limit } = filters;
  const query = useMemo<Filters>(() => ({ search, level, category, days, limit }), [search, level, category, days, limit]);
  const current = snapshot?.filters === query ? snapshot : undefined;
  const waitingForSearch = filters.search.trim() !== search;

  useEffect(() => {
    const controller = new AbortController();
    let running = false;
    async function load() {
      if (running) return;
      running = true;
      setLoading(true);
      try {
        const logs = await logger.getLogs({
          level: query.level === 'all' ? undefined : query.level,
          category: query.category === 'all' ? undefined : query.category,
          startDate: query.days === 'all' ? undefined : new Date(Date.now() - Number(query.days) * 86_400_000),
          searchTerm: query.search,
          limit: Number(query.limit),
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setSnapshot({ filters: query, logs, updatedAt: Date.now(), failed: false });
      } catch {
        if (!controller.signal.aborted) setSnapshot(previous => ({
          filters: query,
          logs: previous?.filters === query ? previous.logs : [],
          updatedAt: previous?.filters === query ? previous.updatedAt : 0,
          failed: true,
        }));
      } finally {
        running = false;
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    const timer = autoRefresh ? window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, 10_000) : undefined;
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [query, revision, autoRefresh]);

  function updateFilters(next: Partial<Filters>) {
    setFilters(previous => ({ ...previous, ...next }));
    setPage(1);
  }

  const logs = waitingForSearch ? [] : current?.logs ?? [];
  const pageCount = Math.max(1, Math.ceil(logs.length / pageSize));
  const activePage = safePage(page, logs.length, pageSize);
  const offset = (activePage - 1) * pageSize;
  const working = waitingForSearch || !current || loading;

  function exportLogs() {
    if (!logs.length || working || current?.failed) return;
    const url = URL.createObjectURL(new Blob([auditLogsCsv(logs)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `activity-log-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    void logUserAction('export_system_logs', 'log_page');
  }

  return <div className="space-y-5">
    <PageHeader title="Activity log" description="Review attendance changes, account activity, and security events.">
      <Button variant="outline" onClick={() => setRevision(value => value + 1)} disabled={working}>
        <RefreshCw aria-hidden="true" /> Refresh
      </Button>
      <Button variant="outline" onClick={exportLogs} disabled={working || !logs.length || current?.failed}>
        <Download aria-hidden="true" /> Export results
      </Button>
      {isOwner && <AuditLogRetention onCleared={() => {
        setSnapshot(undefined);
        setPage(1);
        setRevision(value => value + 1);
      }} />}
    </PageHeader>

    <section aria-label="Find audit entries" className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quick filters">
        {views.map(view => <Button key={view.label} type="button" size="sm"
          variant={level === view.level && category === view.category ? 'secondary' : 'ghost'}
          aria-pressed={level === view.level && category === view.category}
          onClick={() => updateFilters({ level: view.level, category: view.category })}>{view.label}</Button>)}
      </div>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="audit-search">Search</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden="true" />
            <Input id="audit-search" type="search" placeholder="Message, email, action, or record ID" className="pl-9"
              value={filters.search} onChange={event => updateFilters({ search: event.target.value })} />
          </div>
        </div>
        <LogFilter id="audit-level" label="Level" value={level} onChange={value => updateFilters({ level: value as Filters['level'] })}
          options={[[ 'all', 'All levels' ], ...Object.entries(auditLevels)]} />
        <LogFilter id="audit-category" label="Category" value={category} onChange={value => updateFilters({ category: value as Filters['category'] })}
          options={[[ 'all', 'All categories' ], ...Object.entries(auditCategories)]} />
        <LogFilter id="audit-period" label="Date range" value={days} onChange={value => updateFilters({ days: value })}
          options={[[ 'all', 'Any time' ], ['1', 'Last 24 hours'], ['7', 'Last 7 days'], ['30', 'Last 30 days']]} />
        <LogFilter id="audit-limit" label="Maximum results" value={limit} onChange={value => updateFilters({ limit: value })}
          options={['50', '100', '250', '500'].map(value => [value, value])} />
        <div className="flex flex-wrap items-end gap-2 sm:col-span-2 xl:justify-end">
          <Button variant="outline" aria-pressed={autoRefresh} onClick={() => setAutoRefresh(value => !value)}>
            Auto-refresh {autoRefresh ? 'on' : 'off'}
          </Button>
          <Button variant="ghost" onClick={() => { setFilters(defaultFilters); setPage(1); }}>Reset filters</Button>
        </div>
      </div>
    </section>

    <section aria-labelledby="audit-results" className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
        <h2 id="audit-results" className="text-base font-semibold">Entries</h2>
        <p className="text-xs tabular-nums text-muted-foreground" role="status">
          {working ? 'Checking for entries…' : current?.updatedAt ? `Updated ${timeFormat.format(current.updatedAt)}` : 'Update failed'}
        </p>
      </div>
      {current?.failed && !waitingForSearch && <div role="alert" className="flex flex-wrap items-center justify-between gap-2 border-b bg-destructive/5 px-4 py-3 sm:px-5">
        <p className="text-sm">{logs.length ? 'Refresh failed. Showing last loaded entries.' : 'Could not load audit entries.'}</p>
        <Button size="sm" variant="outline" disabled={loading} onClick={() => setRevision(value => value + 1)}>Try again</Button>
      </div>}
      {logs.length ? <>
        <ul className="divide-y">
          {logs.slice(offset, offset + pageSize).map(log => <li key={log.id}><AuditEntry log={log} /></li>)}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 sm:px-5">
          <p className="text-sm tabular-nums text-muted-foreground">
            {offset + 1}–{Math.min(offset + pageSize, logs.length)} of {logs.length}{logs.length === Number(limit) ? ' loaded' : ''}
          </p>
          {pageCount > 1 && <div className="flex items-center gap-2" aria-label="Audit log pages" role="group">
            <Button size="icon" variant="outline" aria-label="Previous page" disabled={activePage <= 1} onClick={() => setPage(activePage - 1)}><ChevronLeft /></Button>
            <span className="text-sm tabular-nums">{activePage} / {pageCount}</span>
            <Button size="icon" variant="outline" aria-label="Next page" disabled={activePage >= pageCount} onClick={() => setPage(activePage + 1)}><ChevronRight /></Button>
          </div>}
        </div>
      </> : <p className="px-4 py-10 text-center text-sm text-muted-foreground">
        {working ? 'Loading entries…' : current?.failed ? 'Audit entries are unavailable.' : 'No entries match these filters.'}
      </p>}
    </section>
  </div>;
}

function LogFilter({ id, label, value, onChange, options }: {
  id: string; label: string; value: string; onChange: (value: string) => void; options: [string, string][];
}) {
  return <div className="min-w-0 space-y-1.5">
    <Label htmlFor={id}>{label}</Label>
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id}><SelectValue /></SelectTrigger>
      <SelectContent>{options.map(([key, name]) => <SelectItem key={key} value={key}>{name}</SelectItem>)}</SelectContent>
    </Select>
  </div>;
}

function AuditEntry({ log }: { log: SystemLog }) {
  const timestamp = Date.parse(log.timestamp);
  const fields = [
    ['Actor', log.userEmail || log.userId], ['Role', log.userRole], ['Action', log.action],
    ['Resource type', log.resourceType], ['Resource ID', log.resourceId], ['Session', log.sessionId],
  ].filter(([, value]) => value);

  return <details className="group min-w-0">
    <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-5 [&::-webkit-details-marker]:hidden">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Badge variant="outline" className={cn('rounded px-1.5', levelTone[log.level])}>{auditLevels[log.level]}</Badge>
          <span className="text-xs text-muted-foreground">{auditCategories[log.category]}</span>
          {Number.isFinite(timestamp) && <time className="text-xs tabular-nums text-muted-foreground" dateTime={log.timestamp}>{timeFormat.format(timestamp)}</time>}
        </div>
        <p className="break-words text-sm font-medium">{log.message}</p>
        {log.userEmail && <p className="break-words text-xs text-muted-foreground">{log.userEmail}</p>}
      </div>
      <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
    </summary>
    <div className="space-y-3 border-t bg-muted/30 px-4 py-3 sm:px-5">
      <dl className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-3">
        <div className="min-w-0"><dt className="text-xs text-muted-foreground">Entry ID</dt><dd className="break-words">{log.id}</dd></div>
        {fields.map(([label, value]) => <div key={label} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{label}</dt><dd className="break-words">{value}</dd>
        </div>)}
      </dl>
      {log.details != null && <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-lg border bg-card p-3 text-xs" tabIndex={0} aria-label="Event data">
        {typeof log.details === 'string' ? log.details : JSON.stringify(log.details, null, 2)}
      </pre>}
    </div>
  </details>;
}
