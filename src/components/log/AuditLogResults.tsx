'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AUDIT_PAGE_SIZE, type AuditLogEntryItem } from './audit-log-helpers';
import { AuditEntry } from './AuditEntry';

interface AuditLogResultsProps {
  entries: AuditLogEntryItem[];
  activePage: number;
  pageCount: number;
  offset: number;
  limit: string;
  working: boolean;
  loading: boolean;
  failed: boolean;
  showErrorAlert: boolean;
  updatedAtLabel: string | null;
  onRetry: () => void;
  onPageChange: (page: number) => void;
}

function getStatusText(working: boolean, updatedAtLabel: string | null): string {
  if (working) return 'Checking for entries…';
  if (updatedAtLabel) return `Updated ${updatedAtLabel}`;
  return 'Update failed';
}

function getEmptyMessage(working: boolean, failed: boolean): string {
  if (working) return 'Loading entries…';
  if (failed) return 'Audit entries are unavailable.';
  return 'No entries match these filters.';
}

export function AuditLogResults({
  entries,
  activePage,
  pageCount,
  offset,
  limit,
  working,
  loading,
  failed,
  showErrorAlert,
  updatedAtLabel,
  onRetry,
  onPageChange,
}: AuditLogResultsProps) {
  const pageEntries = entries.slice(offset, offset + AUDIT_PAGE_SIZE);
  const reachedLimit = entries.length === Number(limit);

  return (
    <section aria-labelledby="audit-results" className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
        <h2 id="audit-results" className="text-base font-semibold">
          Entries
        </h2>
        <p className="text-xs tabular-nums text-muted-foreground" role="status">
          {getStatusText(working, updatedAtLabel)}
        </p>
      </div>
      {showErrorAlert && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 border-b bg-destructive/5 px-4 py-3 sm:px-5">
          <p className="text-sm">
            {entries.length ? 'Refresh failed. Showing last loaded entries.' : 'Could not load audit entries.'}
          </p>
          <Button size="sm" variant="outline" disabled={loading} onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
      {entries.length ? (
        <>
          <ul className="divide-y">
            {pageEntries.map((item) => (
              <li key={item.log.id}>
                <AuditEntry item={item} />
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 sm:px-5">
            <p className="text-sm tabular-nums text-muted-foreground">
              {offset + 1}–{Math.min(offset + AUDIT_PAGE_SIZE, entries.length)} of {entries.length}
              {reachedLimit ? ' loaded' : ''}
            </p>
            {pageCount > 1 && (
              <div className="flex items-center gap-2" aria-label="Audit log pages" role="group">
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="Previous page"
                  disabled={activePage <= 1}
                  onClick={() => onPageChange(activePage - 1)}
                >
                  <ChevronLeft />
                </Button>
                <span className="text-sm tabular-nums">
                  {activePage} / {pageCount}
                </span>
                <Button
                  size="icon"
                  variant="outline"
                  aria-label="Next page"
                  disabled={activePage >= pageCount}
                  onClick={() => onPageChange(activePage + 1)}
                >
                  <ChevronRight />
                </Button>
              </div>
            )}
          </div>
        </>
      ) : (
        <p className="px-4 py-10 text-center text-sm text-muted-foreground">{getEmptyMessage(working, failed)}</p>
      )}
    </section>
  );
}
