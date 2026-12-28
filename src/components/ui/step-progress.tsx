'use client';

import * as React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface StepItem {
  id: string;
  label: string;
}

interface StepProgressProps {
  steps: readonly StepItem[];
  currentIndex: number;
  className?: string;
}

/**
 * Connected Progress Indicator: animates connecting lines between completed steps
 * and clearly distinguishes completed, current, and upcoming steps.
 */
export function StepProgress({ steps, currentIndex, className }: StepProgressProps) {
  return (
    <nav aria-label="Progress" className={cn('w-full', className)}>
      <ol className="flex items-center justify-between">
        {steps.map((step, idx) => {
          const isCompleted = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const isLast = idx === steps.length - 1;

          return (
            <li
              key={step.id}
              aria-current={isCurrent ? 'step' : undefined}
              className={cn('flex items-center', !isLast && 'flex-1')}
            >
              <div className="flex flex-col items-center gap-1.5">
                <span
                  className={cn(
                    'flex size-7 items-center justify-center rounded-full border-2 text-xs font-semibold transition-all duration-300',
                    isCompleted &&
                      'border-primary bg-primary text-primary-foreground scale-100',
                    isCurrent &&
                      'border-primary bg-primary/10 text-primary ring-4 ring-primary/15',
                    !isCompleted &&
                      !isCurrent &&
                      'border-border bg-background text-muted-foreground',
                  )}
                >
                  {isCompleted ? (
                    <Check className="size-3.5 animate-in zoom-in-75 duration-200" aria-hidden="true" />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </span>
                <span
                  className={cn(
                    'text-[11px] font-medium whitespace-nowrap transition-colors duration-200',
                    isCurrent || isCompleted ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {step.label}
                </span>
              </div>

              {!isLast && (
                <div
                  aria-hidden="true"
                  className="mx-2 mb-5 h-0.5 flex-1 overflow-hidden rounded-full bg-border"
                >
                  <div
                    className="h-full origin-left bg-primary transition-transform duration-300 ease-out"
                    style={{ transform: `scaleX(${isCompleted ? 1 : 0})` }}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
