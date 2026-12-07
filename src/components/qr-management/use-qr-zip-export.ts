'use client';

import { useState, useRef, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { Participant, StaffMember } from '@/types';
import { exportLabeledQrZip, type QrEntityType } from './qr-generation';

export function useQrZipExport(appBaseUrl: string, eventLogoUrl?: string) {
  const { toast } = useToast();
  const zipRunning = useRef(false);

  const [isZippingParticipants, setIsZippingParticipants] = useState(false);
  const [isZippingStaff, setIsZippingStaff] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [generationStatus, setGenerationStatus] = useState('');

  const generateAndDownloadZip = useCallback(
    async (items: Array<Participant | StaffMember>, type: QrEntityType) => {
      if (zipRunning.current) return;
      if (!appBaseUrl) {
        toast({
          title: 'Error',
          description: 'Application base URL not available.',
          variant: 'destructive',
        });
        return;
      }
      if (items.length === 0) {
        toast({
          title: 'No Data',
          description: `No ${type}s match filters.`,
          variant: 'default',
        });
        return;
      }

      zipRunning.current = true;
      setGenerationProgress(0);
      setGenerationStatus('Initializing...');
      if (type === 'participant') setIsZippingParticipants(true);
      if (type === 'staff') setIsZippingStaff(true);

      toast({
        title: 'Generating High-Quality QRs',
        description: `Processing ${items.length} ${type}(s) with labels...`,
      });

      try {
        await exportLabeledQrZip({
          items,
          type,
          appBaseUrl,
          eventLogoUrl,
          onStatus: setGenerationStatus,
          onProgress: setGenerationProgress,
        });
        toast({
          title: 'Download Ready',
          description: `Successfully generated ${items.length} labeled QR codes.`,
        });
      } catch (error: unknown) {
        console.error(`Error generating ZIP for ${type}s:`, error);
        toast({
          title: 'Generation Failed',
          description: error instanceof Error ? error.message : 'Could not create labeled QRs.',
          variant: 'destructive',
        });
      } finally {
        zipRunning.current = false;
        if (type === 'participant') setIsZippingParticipants(false);
        if (type === 'staff') setIsZippingStaff(false);
        setGenerationProgress(0);
        setGenerationStatus('');
      }
    },
    [appBaseUrl, eventLogoUrl, toast],
  );

  return {
    isZippingParticipants,
    isZippingStaff,
    generationProgress,
    generationStatus,
    generateAndDownloadZip,
  };
}
