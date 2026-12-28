'use client';

import * as React from 'react';
import { Button, type ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface HoldToConfirmButtonProps extends Omit<ButtonProps, 'onClick'> {
  onConfirm: () => void;
  holdDurationMs?: number;
  holdingLabel?: string;
}

/**
 * Press-and-hold destructive confirmation button.
 * Fills a progress indicator smoothly while held (pointer or Space/Enter key),
 * cancels immediately on early release, and executes onConfirm only at 100%.
 */
export function HoldToConfirmButton({
  children,
  onConfirm,
  holdDurationMs = 1100,
  holdingLabel = 'Hold to confirm…',
  disabled,
  className,
  variant = 'destructive',
  ...props
}: HoldToConfirmButtonProps) {
  const [progress, setProgress] = React.useState(0);
  const [isHolding, setIsHolding] = React.useState(false);
  const rafRef = React.useRef<number | null>(null);
  const startTimeRef = React.useRef<number>(0);
  const completedRef = React.useRef(false);

  const cancelHold = React.useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsHolding(false);
    setProgress(0);
  }, []);

  React.useEffect(() => cancelHold, [cancelHold]);

  const startHold = React.useCallback(() => {
    if (disabled || isHolding) return;
    completedRef.current = false;
    setIsHolding(true);
    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(1, elapsed / holdDurationMs);
      setProgress(pct);
      if (pct >= 1) {
        rafRef.current = null;
        completedRef.current = true;
        setIsHolding(false);
        setProgress(0);
        onConfirm();
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [disabled, isHolding, holdDurationMs, onConfirm]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      startHold();
    }
  }

  function handleKeyUp(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!completedRef.current) cancelHold();
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      disabled={disabled}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        startHold();
      }}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onBlur={cancelHold}
      aria-roledescription="hold to confirm button"
      className={cn('relative overflow-hidden select-none', className)}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-black/25 dark:bg-white/25"
        style={{
          width: `${Math.round(progress * 100)}%`,
          transition: isHolding ? 'none' : 'width 140ms ease-out',
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">
        {isHolding ? holdingLabel : children}
      </span>
    </Button>
  );
}
