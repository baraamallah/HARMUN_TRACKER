import { Suspense } from 'react';
import { LiveSessionClient } from '@/components/session/LiveSessionClient';

export default function SessionLivePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-400">
          Loading session…
        </div>
      }
    >
      <LiveSessionClient />
    </Suspense>
  );
}
