'use client';

import { useEffect } from 'react';
import { registerAppWorker } from '@/lib/app-worker';

export function RegisterWorker() {
  useEffect(() => {
    if (window.isSecureContext && 'serviceWorker' in navigator) {
      void registerAppWorker().catch(() => {
        window.dispatchEvent(new CustomEvent('harmun-diagnostic', { detail: 'Offline setup' }));
      });
    }
  }, []);
  return null;
}
