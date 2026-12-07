'use client';

import * as React from 'react';
import type { AttendanceStatus, Participant } from '@/types';
import { deliverDeviceAlert } from '@/hooks/use-device-alerts';

interface ToastFn {
  (args: { title: string; description: string }): unknown;
}

export function useRestroomBreakAlerts(
  participants: Participant[],
  isLoading: boolean,
  restroomAlertsEnabled: boolean,
  userId: string | undefined,
  toast: ToastFn
) {
  const prevStatusesRef = React.useRef<Record<string, AttendanceStatus>>({});

  React.useEffect(() => {
    if (isLoading) return;
    const previous = prevStatusesRef.current;
    participants.forEach((participant) => {
      if (
        restroomAlertsEnabled &&
        previous[participant.id] &&
        previous[participant.id] !== 'Restroom Break' &&
        participant.status === 'Restroom Break'
      ) {
        toast({
          title: 'Restroom break started',
          description: participant.name + ' is now on a restroom break.',
        });
        if (userId) {
          void deliverDeviceAlert(
            userId,
            'Restroom break started',
            'Open HARMUN to review attendance.'
          ).catch(() => {
            window.dispatchEvent(
              new CustomEvent('harmun-diagnostic', { detail: 'Desktop notifications' })
            );
          });
        }
      }
    });
    prevStatusesRef.current = Object.fromEntries(participants.map((p) => [p.id, p.status]));
  }, [participants, isLoading, restroomAlertsEnabled, toast, userId]);
}
