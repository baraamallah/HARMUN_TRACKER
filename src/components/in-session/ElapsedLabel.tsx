'use client';

import { useState, useEffect } from 'react';
import { formatElapsed } from '@/hooks/use-restroom-alerts';

function computeElapsedText(startTime: string | null | undefined): string {
  if (!startTime) return '0m 0s';
  const start = new Date(startTime);
  if (Number.isNaN(start.getTime())) return '0m 0s';
  return formatElapsed(Date.now() - start.getTime());
}

export function ElapsedLabel({ startTime }: { startTime: string | null | undefined }) {
  const [label, setLabel] = useState('');

  useEffect(() => {
    const update = () => {
      setLabel(computeElapsedText(startTime));
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [startTime]);

  return <span>{label}</span>;
}
