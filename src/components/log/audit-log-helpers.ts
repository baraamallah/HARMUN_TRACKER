import { auditLogsCsv } from '@/lib/audit-log-format';
import { logUserAction } from '@/lib/logging';
import type { LogCategory, LogLevel, SystemLog } from '@/types';

export const AUDIT_PAGE_SIZE = 20;

export type AuditLogFilters = {
  search: string;
  level: LogLevel | 'all';
  category: LogCategory | 'all';
  days: string;
  limit: string;
};

export const DEFAULT_AUDIT_FILTERS: AuditLogFilters = {
  search: '',
  level: 'all',
  category: 'all',
  days: 'all',
  limit: '100',
};

export type AuditLogRequest = {
  query: AuditLogFilters;
  revision: number;
};

export type AuditLogEntryItem = {
  log: SystemLog;
  formattedTime: string | null;
};

export type AuditLogSnapshot = {
  request: AuditLogRequest;
  filters: AuditLogFilters;
  entries: AuditLogEntryItem[];
  updatedAtLabel: string | null;
  failed: boolean;
};

export const AUDIT_QUICK_VIEWS = [
  { label: 'All activity', level: 'all', category: 'all' },
  { label: 'Errors', level: 'error', category: 'all' },
  { label: 'System events', level: 'all', category: 'system_event' },
  { label: 'Security', level: 'all', category: 'security' },
] as const;

export const AUDIT_LEVEL_TONE: Record<LogLevel, string> = {
  error: 'border-destructive/30 bg-destructive/10 text-destructive dark:text-red-300',
  warning: 'border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200',
  info: 'bg-muted text-foreground',
  debug: 'text-muted-foreground',
};

export function buildLogQueryParams(filters: AuditLogFilters, signal: AbortSignal) {
  return {
    level: filters.level === 'all' ? undefined : filters.level,
    category: filters.category === 'all' ? undefined : filters.category,
    startDate: filters.days === 'all' ? undefined : new Date(Date.now() - Number(filters.days) * 86_400_000),
    searchTerm: filters.search,
    limit: Number(filters.limit),
    signal,
  };
}

const auditTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function formatAuditEntries(logs: SystemLog[]): { entries: AuditLogEntryItem[]; updatedAtLabel: string } {
  const entries = logs.map((log) => {
    const parsed = Date.parse(log.timestamp);
    return {
      log,
      formattedTime: Number.isFinite(parsed) ? auditTime.format(parsed) : null,
    };
  });
  return {
    entries,
    updatedAtLabel: auditTime.format(Date.now()),
  };
}

export function buildFailedSnapshot(
  previous: AuditLogSnapshot | undefined,
  request: AuditLogRequest,
  query: AuditLogFilters,
): AuditLogSnapshot {
  const sameFilters = previous?.filters === query;
  return {
    request,
    filters: query,
    entries: sameFilters ? previous.entries : [],
    updatedAtLabel: sameFilters ? previous.updatedAtLabel : null,
    failed: true,
  };
}

export function exportAuditLogsCsv(logs: SystemLog[]) {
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
