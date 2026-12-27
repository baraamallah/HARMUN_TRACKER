'use client';

import * as React from 'react';
import { Bell, Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { formatClock } from '@/lib/session/storage';
import { cn } from '@/lib/utils';

interface CountdownTimerProps {
  label?: string;
  durationSeconds: number;
  resetKey?: string | number;
  size?: 'md' | 'lg';
  onExpire?: () => void;
  className?: string;
}

function playBellChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.7);
  } catch {
    // Ignore autoplay or Web Audio errors.
  }
}

export function CountdownTimer({
  label,
  durationSeconds,
  resetKey,
  size = 'lg',
  onExpire,
  className,
}: CountdownTimerProps) {
  const [remaining, setRemaining] = React.useState(durationSeconds);
  const [running, setRunning] = React.useState(false);
  const [soundEnabled, setSoundEnabled] = React.useState(true);

  React.useEffect(() => {
    setRemaining(durationSeconds);
    setRunning(false);
  }, [durationSeconds, resetKey]);

  React.useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (soundEnabled) playBellChime();
          onExpire?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, soundEnabled, onExpire]);

  const progress = durationSeconds > 0 ? ((durationSeconds - remaining) / durationSeconds) * 100 : 0;
  const isWarning = remaining > 0 && remaining <= Math.min(15, Math.ceil(durationSeconds * 0.2));
  const isExpired = remaining === 0 && durationSeconds > 0;

  return (
    <div
      className={cn(
        'rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900',
        className
      )}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {label || 'Timer'}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setSoundEnabled((v) => !v)}
          className={cn('h-7 gap-1 px-2 text-xs', soundEnabled ? 'text-[#0c4a63] dark:text-[#7ad1ea]' : 'text-slate-400')}
          aria-label="Toggle timer bell sound"
        >
          <Bell className="h-3.5 w-3.5" />
          {soundEnabled ? 'Bell On' : 'Muted'}
        </Button>
      </div>

      <div className="flex flex-col items-center gap-3">
        <div
          className={cn(
            'font-mono font-bold tabular-nums tracking-tight',
            size === 'lg' ? 'text-5xl sm:text-6xl' : 'text-3xl sm:text-4xl',
            isExpired
              ? 'text-red-600 dark:text-red-400'
              : isWarning
                ? 'text-[#d97706] dark:text-[#fbbf24]'
                : 'text-[#0c4a63] dark:text-slate-100'
          )}
        >
          {formatClock(remaining)}
          <span className="ml-2 text-base font-normal text-slate-400">
            / {formatClock(durationSeconds)}
          </span>
        </div>

        <Progress
          value={Math.min(100, Math.max(0, progress))}
          className={cn(
            'h-2.5 w-full',
            isExpired ? '[&>div]:bg-red-500' : isWarning ? '[&>div]:bg-[#faa419]' : '[&>div]:bg-[#0c4a63]'
          )}
        />

        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            onClick={() => setRunning((v) => !v)}
            className="min-w-[110px] bg-[#0c4a63] text-white hover:bg-[#09394d]"
            disabled={remaining === 0}
          >
            {running ? <Pause className="mr-1.5 h-4 w-4" /> : <Play className="mr-1.5 h-4 w-4" />}
            {running ? 'Pause' : 'Start'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setRunning(false);
              setRemaining(durationSeconds);
            }}
          >
            <RotateCcw className="mr-1.5 h-4 w-4" />
            Reset
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRemaining((v) => Math.max(0, v - 15))}
          >
            -15s
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRemaining((v) => v + 15)}
          >
            +15s
          </Button>
        </div>
      </div>
    </div>
  );
}
