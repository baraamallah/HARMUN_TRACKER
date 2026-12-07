'use client';

import { AlertTriangle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { RestroomAlert } from '@/hooks/use-restroom-alerts';
import { ElapsedLabel } from './ElapsedLabel';

export function RestroomAlertsBanner({
  alerts,
  onMarkBack,
}: {
  alerts: RestroomAlert[];
  onMarkBack: (participantId: string) => void;
}) {
  if (alerts.length === 0) return null;

  return (
    <div className="sticky top-14 z-20 w-full px-1">
      <div className="rounded-lg border-2 border-amber-500 bg-amber-50 dark:bg-amber-950/60 dark:border-amber-600 p-2 sm:p-3 shadow-xl backdrop-blur-md">
        <div className="flex items-start gap-2 sm:gap-3">
          <div className="flex-shrink-0 mt-1">
            <AlertTriangle className="h-5 w-5 sm:h-6 sm:w-6 text-amber-600 dark:text-amber-400 animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm sm:text-base font-black text-amber-900 dark:text-amber-100 uppercase tracking-tight">
                {alerts.length} overdue restroom breaks
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {alerts.map((alert) => (
                <div
                  key={alert.participantId}
                  className="flex items-center justify-between gap-2 bg-white dark:bg-amber-900/40 border-2 border-amber-300 dark:border-amber-700 rounded-lg px-2 py-1.5 shadow-sm"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-100 [overflow-wrap:anywhere]">
                      {alert.participantName}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] sm:text-xs text-red-600 dark:text-red-400 font-mono font-black shrink-0">
                      <Clock className="h-3 w-3" />
                      <ElapsedLabel startTime={alert.startTime.toISOString()} />
                    </span>
                  </div>
                  <Button
                    size="sm"
                    variant="default"
                    className="h-7 px-2 text-[10px] font-bold bg-green-600 hover:bg-green-700 text-white shrink-0"
                    onClick={() => onMarkBack(alert.participantId)}
                  >
                    Mark back
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
