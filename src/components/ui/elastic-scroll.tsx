'use client';

import * as React from 'react';
import { prefersReducedMotion } from '@/lib/micro-interactions';
import { cn } from '@/lib/utils';

interface ElasticScrollProps extends React.HTMLAttributes<HTMLDivElement> {
  maxPull?: number;
}

/**
 * Adds subtle elastic rubber-band overscroll resistance at top/bottom scroll boundaries
 * without interfering with native scrolling. Supports both touch and trackpad/wheel.
 */
export function ElasticScroll({
  children,
  className,
  maxPull = 26,
  ...props
}: ElasticScrollProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const touchStartY = React.useRef<number | null>(null);
  const pullRef = React.useRef(0);
  const resetTimerRef = React.useRef<number | null>(null);

  const applyTransform = React.useCallback((offset: number, spring = false) => {
    const el = contentRef.current;
    if (!el) return;
    el.style.transition = spring
      ? 'transform 340ms cubic-bezier(0.22, 1.32, 0.36, 1)'
      : 'none';
    el.style.transform = offset === 0 ? '' : `translate3d(0, ${offset.toFixed(1)}px, 0)`;
  }, []);

  const springBack = React.useCallback(() => {
    pullRef.current = 0;
    applyTransform(0, true);
  }, [applyTransform]);

  React.useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    };
  }, []);

  function damped(delta: number): number {
    const sign = Math.sign(delta);
    const abs = Math.abs(delta);
    return sign * maxPull * (1 - Math.exp(-abs / 90));
  }

  function handleTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    if (prefersReducedMotion()) return;
    touchStartY.current = e.touches[0]?.clientY ?? null;
  }

  function handleTouchMove(e: React.TouchEvent<HTMLDivElement>) {
    if (prefersReducedMotion() || touchStartY.current === null) return;
    const container = containerRef.current;
    if (!container) return;

    const currentY = e.touches[0]?.clientY ?? touchStartY.current;
    const delta = currentY - touchStartY.current;
    const atTop = container.scrollTop <= 0;
    const atBottom =
      container.scrollTop + container.clientHeight >= container.scrollHeight - 1;

    if ((atTop && delta > 0) || (atBottom && delta < 0)) {
      const next = damped(delta * 0.45);
      pullRef.current = next;
      applyTransform(next, false);
    } else if (pullRef.current !== 0) {
      springBack();
    }
  }

  function handleTouchEnd() {
    touchStartY.current = null;
    if (pullRef.current !== 0) springBack();
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (prefersReducedMotion()) return;
    const container = containerRef.current;
    if (!container) return;

    const atTop = container.scrollTop <= 0;
    const atBottom =
      container.scrollTop + container.clientHeight >= container.scrollHeight - 1;

    if ((atTop && e.deltaY < 0) || (atBottom && e.deltaY > 0)) {
      const next = damped(pullRef.current - e.deltaY * 0.12);
      pullRef.current = next;
      applyTransform(next, false);
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = window.setTimeout(springBack, 110);
    }
  }

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onWheel={handleWheel}
      className={cn('overflow-y-auto overscroll-contain', className)}
      {...props}
    >
      <div ref={contentRef} className="will-change-transform">
        {children}
      </div>
    </div>
  );
}
