'use client';

import { useCallback, useEffect, useState } from 'react';
import { getPublicSupabase, getSupabase } from '@/lib/supabase';
import type { SyncState } from '@/components/dashboard/Workspace';

type Source = 'workspace' | 'public-roll-call';
let nextChannelId = 0;

export function useLiveData<T>(load: (signal: AbortSignal) => Promise<T>, source: Source, enabled = true) {
  const [data, setData] = useState<T>();
  const [state, setState] = useState<SyncState>('connecting');
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    if (!enabled) {
      setData(undefined);
      setUpdatedAt(null);
      setState('connecting');
      setError(null);
      return;
    }

    let client;
    try {
      client = source === 'workspace' ? getSupabase() : getPublicSupabase();
    } catch (error) {
      setState('error');
      setError(error instanceof Error ? error.message : 'Unable to configure Supabase.');
      return;
    }

    let active = true;
    let connected = false;
    let interrupted = false;
    let pending = false;
    let running = false;
    let debounce: ReturnType<typeof setTimeout> | undefined;
    const abort = new AbortController();
    setState('connecting');
    setError(null);

    async function reconcile() {
      if (!active || running) return;
      running = true;
      pending = false;
      try {
        const fresh = await load(abort.signal);
        if (!active) return;
        setData(fresh);
        setUpdatedAt(Date.now());
        setState(connected ? 'live' : interrupted ? 'error' : 'cached');
        setError(interrupted ? 'Live updates are interrupted. The roll sheet will retry automatically.' : null);
      } catch (error) {
        if (active) {
          const permissionDenied = error instanceof Error && 'code' in error && error.code === '42501';
          if (!permissionDenied) window.dispatchEvent(new CustomEvent('harmun-diagnostic', { detail: 'Live data request' }));
          if (permissionDenied || source === 'public-roll-call') setData(undefined);
          setState('error');
          setError(permissionDenied ? 'Your account cannot access this data.' : 'Could not load current data. Reconnecting will retry the request.');
        }
      } finally {
        running = false;
        if (pending && active) schedule();
      }
    }

    function schedule() {
      pending = true;
      clearTimeout(debounce);
      debounce = setTimeout(reconcile, 100);
    }

    const channel = client.channel(`harmun-${source}-${++nextChannelId}`);
    const tables = source === 'workspace' ? ['workspace_revision'] : ['public_roll_call_revision', 'public_conference'];
    tables.forEach(table => channel.on('postgres_changes', { event: '*', schema: 'public', table }, schedule));
    channel.subscribe(status => {
      if (!active) return;
      connected = status === 'SUBSCRIBED';
      interrupted = !connected;
      if (interrupted) {
        setState('error');
        setError('Live updates are interrupted. The roll sheet will retry automatically.');
      }
      // Fetch on every join to recover changes between the previous connection and this one.
      schedule();
    });

    const reconcileVisible = () => { if (document.visibilityState === 'visible') schedule(); };
    window.addEventListener('online', schedule);
    document.addEventListener('visibilitychange', reconcileVisible);
    // Reconcile periodically in case a tab was suspended or a change frame was missed.
    const interval = setInterval(reconcileVisible, 30_000);
    void reconcile();

    return () => {
      active = false;
      abort.abort();
      clearTimeout(debounce);
      clearInterval(interval);
      window.removeEventListener('online', schedule);
      document.removeEventListener('visibilitychange', reconcileVisible);
      void client.removeChannel(channel);
    };
  }, [load, source, enabled, revision]);

  return { data: enabled ? data : undefined, state, error, updatedAt, loading: enabled && data === undefined && state !== 'error', refresh };
}
