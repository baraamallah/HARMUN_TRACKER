'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Download, RefreshCw } from 'lucide-react';
import { AuditLogRetention } from '@/components/dashboard/AuditLogRetention';
import { PageHeader } from '@/components/dashboard/Workspace';
import { AuditLogFiltersPanel } from '@/components/log/AuditLogFiltersPanel';
import { AuditLogResults } from '@/components/log/AuditLogResults';
import {
  AUDIT_PAGE_SIZE,
  DEFAULT_AUDIT_FILTERS,
  exportAuditLogsCsv,
  type AuditLogFilters,
} from '@/components/log/audit-log-helpers';
import { useAuditLogs } from '@/components/log/use-audit-logs';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useDebounce } from '@/hooks/use-debounce';
import { safePage } from '@/lib/dashboard-filters';

export default function LogPage() {
  const { userAppRole, permissions, authSessionLoading, loggedInUser } = useAuth();
  if (authSessionLoading) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Opening activity log…
      </p>
    );
  }
  const canViewLogs = userAppRole === 'owner' || (userAppRole === 'admin' && Boolean(permissions?.canAccessLogs));
  if (!canViewLogs) {
    return (
      <section className="max-w-xl space-y-5 rounded-xl border bg-card p-6">
        <PageHeader
          title="Activity log access required"
          description="Ask the conference owner to grant your account log access."
        />
        <Button asChild variant="outline">
          <Link href="/">Return to attendance</Link>
        </Button>
      </section>
    );
  }
  return <AuditLog key={loggedInUser?.id} isOwner={userAppRole === 'owner'} />;
}

function AuditLog({ isOwner }: { isOwner: boolean }) {
  const [filters, setFilters] = useState<AuditLogFilters>(DEFAULT_AUDIT_FILTERS);
  const [page, setPage] = useState(1);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const search = useDebounce(filters.search.trim(), 250);
  const { level, category, days, limit } = filters;
  const query = useMemo<AuditLogFilters>(
    () => ({ search, level, category, days, limit }),
    [search, level, category, days, limit],
  );

  const { current, loading, refresh, resetAndRefresh } = useAuditLogs(query, autoRefresh);
  const waitingForSearch = filters.search.trim() !== search;
  const entries = waitingForSearch ? [] : current?.entries ?? [];
  const pageCount = Math.max(1, Math.ceil(entries.length / AUDIT_PAGE_SIZE));
  const activePage = safePage(page, entries.length, AUDIT_PAGE_SIZE);
  const offset = (activePage - 1) * AUDIT_PAGE_SIZE;
  const working = waitingForSearch || !current || loading;
  const canExport = !working && entries.length > 0 && !current?.failed;

  function updateFilters(next: Partial<AuditLogFilters>) {
    setFilters((previous) => ({ ...previous, ...next }));
    setPage(1);
  }

  function handleResetFilters() {
    setFilters(DEFAULT_AUDIT_FILTERS);
    setPage(1);
  }

  function handleCleared() {
    setPage(1);
    resetAndRefresh();
  }

  function handleExport() {
    if (!canExport) return;
    exportAuditLogsCsv(entries.map((entry) => entry.log));
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Activity log" description="Review attendance changes, account activity, and security events.">
        <Button variant="outline" onClick={refresh} disabled={working}>
          <RefreshCw aria-hidden="true" /> Refresh
        </Button>
        <Button variant="outline" onClick={handleExport} disabled={!canExport}>
          <Download aria-hidden="true" /> Export results
        </Button>
        {isOwner && <AuditLogRetention onCleared={handleCleared} />}
      </PageHeader>

      <AuditLogFiltersPanel
        filters={filters}
        autoRefresh={autoRefresh}
        onUpdateFilters={updateFilters}
        onToggleAutoRefresh={() => setAutoRefresh((value) => !value)}
        onResetFilters={handleResetFilters}
      />

      <AuditLogResults
        entries={entries}
        activePage={activePage}
        pageCount={pageCount}
        offset={offset}
        limit={limit}
        working={working}
        loading={loading}
        failed={Boolean(current?.failed)}
        showErrorAlert={Boolean(current?.failed) && !waitingForSearch}
        updatedAtLabel={current?.updatedAtLabel ?? null}
        onRetry={refresh}
        onPageChange={setPage}
      />
    </div>
  );
}
