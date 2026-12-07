'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { logger } from '@/lib/logging';
import {
  buildFailedSnapshot,
  buildLogQueryParams,
  formatAuditEntries,
  type AuditLogFilters,
  type AuditLogSnapshot,
} from './audit-log-helpers';

export function useAuditLogs(query: AuditLogFilters, autoRefresh: boolean) {
  const [revision, setRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<AuditLogSnapshot>();

  const request = useMemo(() => ({ query, revision }), [query, revision]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function load() {
      try {
        const logs = await logger.getLogs(buildLogQueryParams(query, controller.signal));
        if (cancelled) return;
        const { entries, updatedAtLabel } = formatAuditEntries(logs);
        setSnapshot({ request, filters: query, entries, updatedAtLabel, failed: false });
      } catch {
        if (cancelled) return;
        setSnapshot((previous) => buildFailedSnapshot(previous, request, query));
      }
    }

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [query, request]);

  useEffect(() => {
    if (!autoRefresh) return;
    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        setRevision((value) => value + 1);
      }
    }, 10_000);
    return () => clearInterval(intervalId);
  }, [autoRefresh]);

  const refresh = useCallback(() => {
    setRevision((value) => value + 1);
  }, []);

  const resetAndRefresh = useCallback(() => {
    setSnapshot(undefined);
    setRevision((value) => value + 1);
  }, []);

  const current = snapshot?.filters === query ? snapshot : undefined;
  const loading = snapshot?.request !== request;

  return { current, loading, refresh, resetAndRefresh };
}
