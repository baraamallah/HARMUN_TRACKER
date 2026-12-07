'use client';

import { ChevronDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { auditCategories, auditLevels } from '@/lib/audit-log-format';
import { cn } from '@/lib/utils';
import { AUDIT_LEVEL_TONE, type AuditLogEntryItem } from './audit-log-helpers';

export function AuditEntry({ item }: { item: AuditLogEntryItem }) {
  const { log, formattedTime } = item;
  const fields = [
    ['Actor', log.userEmail || log.userId],
    ['Role', log.userRole],
    ['Action', log.action],
    ['Resource type', log.resourceType],
    ['Resource ID', log.resourceId],
    ['Session', log.sessionId],
  ].filter(([, value]) => value);

  return (
    <details className="group min-w-0">
      <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:px-5 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Badge variant="outline" className={cn('rounded px-1.5', AUDIT_LEVEL_TONE[log.level])}>
              {auditLevels[log.level]}
            </Badge>
            <span className="text-xs text-muted-foreground">{auditCategories[log.category]}</span>
            {formattedTime && (
              <time className="text-xs tabular-nums text-muted-foreground" dateTime={log.timestamp}>
                {formattedTime}
              </time>
            )}
          </div>
          <p className="break-words text-sm font-medium">{log.message}</p>
          {log.userEmail && <p className="break-words text-xs text-muted-foreground">{log.userEmail}</p>}
        </div>
        <ChevronDown
          className="size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </summary>
      <div className="space-y-3 border-t bg-muted/30 px-4 py-3 sm:px-5">
        <dl className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-3">
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Entry ID</dt>
            <dd className="break-words">{log.id}</dd>
          </div>
          {fields.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
        </dl>
        {log.details != null && (
          <pre
            className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-lg border bg-card p-3 text-xs"
            tabIndex={0}
            aria-label="Event data"
          >
            {typeof log.details === 'string' ? log.details : JSON.stringify(log.details, null, 2)}
          </pre>
        )}
      </div>
    </details>
  );
}
