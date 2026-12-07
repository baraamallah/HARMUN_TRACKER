'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

export interface CheckinRecordConfig<T> {
  routeBasePath: string;
  idFieldLabel: string;
  fetchRecord: (id: string) => Promise<T | null>;
  notFoundPageError: (id: string) => string;
  notFoundToastDescription: (id: string) => string;
  fetchErrorPageMessage: string;
  fetchErrorToastDescription: string;
  fetchErrorLogLabel: string;
}

export function useCheckinRecord<T>(
  recordId: string | null,
  isAuthenticated: boolean,
  config: CheckinRecordConfig<T>,
) {
  const router = useRouter();
  const { toast } = useToast();

  const shouldInitialLoad = Boolean(recordId && isAuthenticated);
  const [record, setRecord] = React.useState<T | null>(null);
  const [lookupPhase, setLookupPhase] = React.useState<'loading' | 'settled'>(shouldInitialLoad ? 'loading' : 'settled');
  const isLoading = lookupPhase === 'loading';
  const [pageError, setPageError] = React.useState<string | null>(null);
  const [manualIdInput, setManualIdInput] = React.useState('');
  const [isManualLookupLoading, setIsManualLookupLoading] = React.useState(false);

  const lookupRequest = React.useRef(0);

  const runLookup = React.useCallback(
    async (id: string, resetBeforeFetch: boolean) => {
      const request = ++lookupRequest.current;
      if (resetBeforeFetch) {
        setLookupPhase('loading');
        setPageError(null);
      }

      try {
        const fetched = await config.fetchRecord(id);
        if (request !== lookupRequest.current) return;
        if (fetched) {
          setRecord(fetched);
        } else {
          setPageError(config.notFoundPageError(id));
          setRecord(null);
          toast({
            title: 'Not Found',
            description: config.notFoundToastDescription(id),
            variant: 'destructive',
          });
        }
      } catch (error: unknown) {
        if (request !== lookupRequest.current) return;
        console.error(config.fetchErrorLogLabel, error);
        setPageError(config.fetchErrorPageMessage);
        toast({
          title: 'Error Loading Data',
          description: config.fetchErrorToastDescription,
          variant: 'destructive',
        });
      } finally {
        if (request === lookupRequest.current) {
          setLookupPhase('settled');
          setIsManualLookupLoading(false);
        }
      }
    },
    [config, toast],
  );

  React.useEffect(() => {
    if (!recordId || !isAuthenticated) return;
    void runLookup(recordId, false);
    return () => {
      lookupRequest.current += 1;
    };
  }, [isAuthenticated, recordId, runLookup]);

  const refreshRecord = React.useCallback(
    (id?: string | null) => {
      const targetId = id ?? recordId;
      if (targetId) {
        void runLookup(targetId, true);
      }
    },
    [recordId, runLookup],
  );

  const handleManualLookup = React.useCallback(() => {
    const trimmed = manualIdInput.trim();
    if (!trimmed) {
      toast({
        title: 'ID Required',
        description: `Please enter a ${config.idFieldLabel}.`,
        variant: 'destructive',
      });
      return;
    }
    setIsManualLookupLoading(true);
    if (trimmed === recordId) {
      void runLookup(trimmed, true);
    } else {
      router.push(`${config.routeBasePath}?id=${encodeURIComponent(trimmed)}`);
    }
  }, [config, manualIdInput, recordId, router, runLookup, toast]);

  return {
    record,
    setRecord,
    isLoading,
    pageError,
    setPageError,
    manualIdInput,
    setManualIdInput,
    isManualLookupLoading,
    refreshRecord,
    handleManualLookup,
  };
}
