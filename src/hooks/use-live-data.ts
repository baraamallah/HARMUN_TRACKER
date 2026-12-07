'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getPublicSupabase, getSupabase } from '@/lib/supabase';
import type { SyncState } from '@/components/dashboard/Workspace';

type Source = 'workspace' | 'public-roll-call';
let nextChannelId = 0;

interface LiveSubscriptionOptions<T> {
  load: (signal: AbortSignal) => Promise<T>;
  source: Source;
  onData: (fresh: T, nextState: SyncState, nextError: string | null) => void;
  onStateChange: (nextState: SyncState, nextError: string | null) => void;
  onClearData: () => void;
}

function subscribeLiveData<T>({
  load,
  source,
  onData,
  onStateChange,
  onClearData,
}: LiveSubscriptionOptions<T>): () => void {
  let client;
  try {
    client = source === 'workspace' ? getSupabase() : getPublicSupabase();
  } catch (error) {
    onStateChange('error', error instanceof Error ? error.message : 'Unable to configure Supabase.');
    return () => {};
  }

  let active = true;
  let connected = false;
  let interrupted = false;
  let pending = false;
  let running = false;
  let debounce: ReturnType<typeof setTimeout> | undefined;
  const abort = new AbortController();
  onStateChange('connecting', null);

  async function reconcile() {
    if (!active || running) return;
    running = true;
    pending = false;
    try {
      const fresh = await load(abort.signal);
      if (!active) return;
      onData(
        fresh,
        connected ? 'live' : interrupted ? 'error' : 'cached',
        interrupted ? 'Live updates are interrupted. The roll sheet will retry automatically.' : null,
      );
    } catch (error) {
      if (active) {
        const permissionDenied = error instanceof Error && 'code' in error && error.code === '42501';
        if (!permissionDenied) window.dispatchEvent(new CustomEvent('harmun-diagnostic', { detail: 'Live data request' }));
        if (permissionDenied || source === 'public-roll-call') onClearData();
        onStateChange(
          'error',
          permissionDenied ? 'Your account cannot access this data.' : 'Could not load current data. Reconnecting will retry the request.',
        );
      }
    } finally {
      running = false;
      if (pending && active) schedule();
    }
  }

  function schedule() {
    if (!active) return;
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
      onStateChange('error', 'Live updates are interrupted. The roll sheet will retry automatically.');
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
}

interface LiveSnapshot<T> {
  scope: object;
  data?: T;
  state: SyncState;
  updatedAt: number | null;
  error: string | null;
}

export function useLiveData<T>(load: (signal: AbortSignal) => Promise<T>, source: Source, enabled = true) {
  // Each source and loader owns its snapshot. A refresh within that scope keeps the last data visible.
  const scope = useMemo(() => ({ load, source, enabled }), [load, source, enabled]);
  const initial = useMemo<LiveSnapshot<T>>(
    () => ({ scope, state: 'connecting', updatedAt: null, error: null }),
    [scope],
  );
  const [snapshot, setSnapshot] = useState(initial);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    if (!scope.enabled) return;

    function updateSnapshot(update: Partial<Omit<LiveSnapshot<T>, 'scope'>>) {
      setSnapshot(current => ({
        ...(current.scope === scope ? current : initial),
        ...update,
      }));
    }

    return subscribeLiveData({
      load: scope.load,
      source: scope.source,
      onData: (data, state, error) => updateSnapshot({ data, state, error, updatedAt: Date.now() }),
      onStateChange: (state, error) => updateSnapshot({ state, error }),
      onClearData: () => updateSnapshot({ data: undefined, updatedAt: null }),
    });
  }, [scope, initial, revision]);

  const { data, state, error, updatedAt } = snapshot.scope === scope ? snapshot : initial;
  return { data, state, error, updatedAt, loading: enabled && data === undefined && state !== 'error', refresh };
}
