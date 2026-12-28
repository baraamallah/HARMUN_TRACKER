'use client';

import * as React from 'react';
import { ArrowLeft, ArrowRight, Check, CircleAlert, RefreshCw, WifiOff, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

export function PageHeader({ eyebrow, title, description, children }: {
  eyebrow?: string; title: string; description?: string; children?: React.ReactNode;
}) {
  return <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-start">
    <div className="min-w-0">{eyebrow && <p className="page-eyebrow">{eyebrow}</p>}<h1 className="page-title">{title}</h1>
      {description && <p className="page-description">{description}</p>}
    </div>
    {children && <div className="flex min-w-0 flex-wrap items-center gap-2 xl:max-w-[50%] xl:justify-end xl:pt-7">{children}</div>}
  </div>;
}

export type SyncState = 'connecting' | 'live' | 'cached' | 'error';

function subscribeToConnectivity(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

const getOnlineSnapshot = () => navigator.onLine;
const getOnlineServerSnapshot = () => true;

const syncStatus: Record<SyncState, { label: string; Icon: LucideIcon }> = {
  connecting: { label: 'Connecting…', Icon: RefreshCw },
  live: { label: 'Live updates', Icon: Check },
  cached: { label: 'Connecting · showing last loaded data', Icon: RefreshCw },
  error: { label: 'Updates interrupted', Icon: CircleAlert },
};
const offlineStatus = { label: 'Offline', Icon: WifiOff };
const updateTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Beirut', hour: '2-digit', minute: '2-digit' });

export function LiveStatus({ state, updatedAt, onRetry }: { state: SyncState; updatedAt?: number | null; onRetry?: () => void }) {
  const online = React.useSyncExternalStore(subscribeToConnectivity, getOnlineSnapshot, getOnlineServerSnapshot);
  const { label, Icon } = online ? syncStatus[state] : offlineStatus;
  const isLive = online && state === 'live';
  const isConnecting = online && state === 'connecting';
  const showReconnect = online && state === 'error' && Boolean(onRetry);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        role="status"
        className={cn(
          'inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-medium',
          isLive
            ? 'border-emerald-500/30 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-200'
            : 'border-border bg-muted text-muted-foreground',
        )}
      >
        {isLive ? (
          <span className="relative flex size-2 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
          </span>
        ) : (
          <Icon className={cn('h-3.5 w-3.5', isConnecting && 'animate-spin')} aria-hidden="true" />
        )}
        {label}
      </span>
      {updatedAt && (
        <span className="hidden text-xs tabular-nums text-muted-foreground xl:inline">
          Updated {updateTime.format(updatedAt)}
        </span>
      )}
      {showReconnect && <Button variant="outline" size="sm" onClick={onRetry}>Reconnect</Button>}
    </div>
  );
}

export type Metric = { label: string; value: number; detail: string; icon: LucideIcon; tone?: 'teal' | 'blue' | 'amber' | 'rose'; onClick?: () => void; selected?: boolean };
const tones = {
  teal: 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300',
  blue: 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  amber: 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
};
export function MetricGrid({ items, loading = false }: { items: Metric[]; loading?: boolean }) {
  return <section aria-label="Attendance overview" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
    {items.map(({ label, value, detail, icon: Icon, tone, onClick, selected }) => {
      const content = <><div className="flex items-center justify-between gap-2"><span className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</span><span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', tone ? tones[tone] : 'bg-accent text-accent-foreground')}><Icon className="h-4 w-4" aria-hidden="true" /></span></div>
        <span className="text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">{loading ? '—' : value.toLocaleString()}</span><span className="text-xs leading-5 text-muted-foreground">{detail}</span></>;
      return onClick ? <button key={label} type="button" className="metric-card" onClick={onClick} aria-pressed={selected} aria-label={`Filter by ${label}: ${loading ? 'loading' : value}`}>{content}</button> : <div key={label} className="metric-card">{content}</div>;
    })}
  </section>;
}

export function Pagination({ page, pageSize, total, onPageChange, onPageSizeChange }: {
  page: number; pageSize: number; total: number; onPageChange: (page: number) => void; onPageSizeChange: (size: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return <nav aria-label="Table pagination" className="flex flex-col items-center justify-between gap-4 rounded-xl px-1 py-2 sm:flex-row">
    <p className="text-sm text-muted-foreground" role="status">{total ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total.toLocaleString()}` : 'No results'} <span className="sr-only">records</span></p>
    <div className="flex max-w-full flex-wrap items-center justify-center gap-2"><Select value={String(pageSize)} onValueChange={v => onPageSizeChange(Number(v))}><SelectTrigger className="h-10 w-28 bg-card" aria-label="Rows per page"><SelectValue /></SelectTrigger><SelectContent>{[10, 25, 50, 100].map(n => <SelectItem key={n} value={String(n)}>{n} per page</SelectItem>)}</SelectContent></Select>
      <Button variant="outline" size="icon" className="h-10 w-10" aria-label="Previous page" disabled={page <= 1} onClick={() => onPageChange(page - 1)}><ArrowLeft /></Button>
      <span className="min-w-12 text-center text-sm tabular-nums">{page} <span className="text-muted-foreground">/ {pages}</span></span>
      <Button variant="outline" size="icon" className="h-10 w-10" aria-label="Next page" disabled={page >= pages} onClick={() => onPageChange(page + 1)}><ArrowRight /></Button>
    </div>
  </nav>;
}
