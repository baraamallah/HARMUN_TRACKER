'use client';

import * as React from 'react';
import { Trash2 } from 'lucide-react';
import { prefersReducedMotion } from '@/lib/micro-interactions';
import { cn } from '@/lib/utils';

interface SwipeableItemProps {
  children: React.ReactNode;
  onSwipeDismiss: () => void;
  actionLabel?: string;
  threshold?: number;
  className?: string;
}

/**
 * Progressive swipe-left-to-dismiss wrapper for notification rows & cards.
 * Reveals action progressively with swipe distance, snaps smoothly, and preserves clicks.
 */
export function SwipeableItem({
  children,
  onSwipeDismiss,
  actionLabel = 'Dismiss',
  threshold = 84,
  className,
}: SwipeableItemProps) {
  const [offsetX, setOffsetX] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const [dismissing, setDismissing] = React.useState(false);
  const startRef = React.useRef<{ x: number; y: number; locked: 'x' | 'y' | null } | null>(null);

  const progress = Math.min(1, Math.abs(offsetX) / threshold);
  const armed = Math.abs(offsetX) >= threshold;

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // Ignore drags starting on interactive buttons/links so clicks never break
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, [role="button"]')) return;
    startRef.current = { x: e.clientX, y: e.clientY, locked: null };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const start = startRef.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (start.locked === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      start.locked = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (start.locked === 'x') {
        setDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    }

    if (start.locked !== 'x') return;
    // Only allow left swipe (negative dx) with soft resistance past threshold
    if (dx >= 0) {
      setOffsetX(0);
      return;
    }
    const clamped =
      Math.abs(dx) <= threshold
        ? dx
        : -threshold - (Math.abs(dx) - threshold) * 0.35;
    setOffsetX(clamped);
  }

  function finishDrag() {
    if (!startRef.current) return;
    const wasArmed = Math.abs(offsetX) >= threshold;
    startRef.current = null;
    setDragging(false);

    if (wasArmed) {
      if (prefersReducedMotion()) {
        onSwipeDismiss();
      } else {
        setDismissing(true);
        setOffsetX(-260);
        window.setTimeout(onSwipeDismiss, 190);
      }
    } else {
      setOffsetX(0);
    }
  }

  return (
    <div
      className={cn(
        'relative overflow-hidden transition-[max-height,opacity] duration-200',
        dismissing && 'opacity-0',
        className,
      )}
    >
      {/* Revealed progressive action backdrop */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 flex items-center justify-end gap-1.5 px-4 text-xs font-medium transition-colors',
          armed
            ? 'bg-destructive text-destructive-foreground'
            : 'bg-destructive/15 text-destructive',
        )}
        style={{ opacity: Math.min(1, progress * 1.25) }}
      >
        <Trash2
          className="size-4 transition-transform"
          style={{ transform: `scale(${0.8 + progress * 0.3})` }}
        />
        <span>{armed ? `Release to ${actionLabel.toLowerCase()}` : actionLabel}</span>
      </div>

      {/* Foreground swipeable content */}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className="relative bg-popover touch-pan-y select-none"
        style={{
          transform: offsetX !== 0 ? `translate3d(${offsetX}px, 0, 0)` : undefined,
          transition: dragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {children}
      </div>
    </div>
  );
}
