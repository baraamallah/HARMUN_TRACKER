'use client';

import * as React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Edit3,
  RotateCcw,
  Save,
} from 'lucide-react';
import { Alert, AlertAction, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface MultiStepDefinition {
  id: string;
  title: string;
  description: string;
  hasError?: boolean;
  isComplete?: boolean;
}

interface MultiStepFormShellProps {
  steps: readonly MultiStepDefinition[];
  currentStep: number;
  onStepChange: (index: number) => void;
  onNext: () => void;
  onBack: () => void;
  onSaveDraft: () => void;
  onCancel: () => void;
  draftSavedLabel?: string | null;
  restoredDraftAt?: string | null;
  onClearDraft?: () => void;
  isPending: boolean;
  isSubmitDisabled: boolean;
  submitLabel: string;
  children: React.ReactNode;
}

export function MultiStepFormShell({
  steps,
  currentStep,
  onStepChange,
  onNext,
  onBack,
  onSaveDraft,
  onCancel,
  draftSavedLabel,
  restoredDraftAt,
  onClearDraft,
  isPending,
  isSubmitDisabled,
  submitLabel,
  children,
}: MultiStepFormShellProps) {
  const isFirst = currentStep === 0;
  const isLast = currentStep === steps.length - 1;
  const activeStep = steps[currentStep];

  return (
    <div className="flex flex-col gap-4">
      {restoredDraftAt && (
        <Alert variant="info" role="status" className="py-2.5">
          <Save className="size-4" aria-hidden="true" />
          <AlertDescription className="mt-0 text-xs">
            Restored saved draft from <strong>{restoredDraftAt}</strong>.
          </AlertDescription>
          {onClearDraft && (
            <AlertAction>
              <Button type="button" variant="ghost" size="xs" onClick={onClearDraft}>
                <RotateCcw aria-hidden="true" />
                <span>Reset</span>
              </Button>
            </AlertAction>
          )}
        </Alert>
      )}

      {/* Mobile horizontal step navigation */}
      <nav
        aria-label="Form steps"
        className="flex gap-1.5 overflow-x-auto pb-1 md:hidden"
      >
        {steps.map((step, idx) => {
          const isCurrent = idx === currentStep;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => onStepChange(idx)}
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                isCurrent
                  ? 'border-primary bg-primary text-primary-foreground'
                  : step.hasError
                    ? 'border-destructive/50 bg-destructive/5 text-destructive'
                    : 'border-border bg-card text-muted-foreground hover:bg-accent',
              )}
            >
              <span className="tabular-nums">{idx + 1}.</span>
              <span>{step.title}</span>
              {step.hasError && <AlertCircle className="size-3" aria-hidden="true" />}
              {!step.hasError && step.isComplete && !isCurrent && (
                <Check className="size-3 text-emerald-600" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Main 2-column desktop layout: interactive sidebar + active step body */}
      <div className="grid gap-5 md:grid-cols-[210px_minmax(0,1fr)]">
        <aside
          aria-label="Form sections"
          className="hidden flex-col gap-0 rounded-xl border bg-muted/25 p-2.5 md:flex"
        >
          {steps.map((step, idx) => {
            const isCurrent = idx === currentStep;
            const isPast = idx < currentStep;
            const isLastStep = idx === steps.length - 1;
            return (
              <div key={step.id} className="relative">
                {!isLastStep && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[19px] top-7 bottom-0 w-0.5 overflow-hidden bg-border"
                  >
                    <div
                      className="h-full w-full origin-top bg-primary transition-transform duration-300 ease-out"
                      style={{ transform: `scaleY(${isPast || step.isComplete ? 1 : 0})` }}
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onStepChange(idx)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={cn(
                    'group relative z-10 flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isCurrent
                      ? 'bg-background text-foreground shadow-xs ring-1 ring-border'
                      : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition-all duration-200',
                      step.hasError
                        ? 'border-destructive bg-destructive text-destructive-foreground'
                        : isCurrent
                          ? 'border-primary bg-primary text-primary-foreground'
                          : step.isComplete || isPast
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-background text-muted-foreground',
                    )}
                  >
                    {step.hasError ? (
                      '!'
                    ) : step.isComplete && !isCurrent ? (
                      <Check className="size-3" aria-hidden="true" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold">{step.title}</span>
                    <span className="block truncate text-[11px] opacity-75">{step.description}</span>
                  </span>
                </button>
              </div>
            );
          })}
        </aside>

        <div className="flex min-w-0 flex-col">
          <div className="mb-3 flex items-baseline justify-between gap-2 border-b pb-2.5">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Step {currentStep + 1} of {steps.length}
              </p>
              <h3 className="text-base font-semibold text-foreground">{activeStep?.title}</h3>
            </div>
            {draftSavedLabel && (
              <span
                role="status"
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 animate-content-fade"
              >
                {draftSavedLabel}
              </span>
            )}
          </div>

          <div
            key={activeStep?.id}
            className="animate-content-fade max-h-[54vh] space-y-4 overflow-y-auto pr-1"
          >
            {children}
          </div>
        </div>
      </div>

      {/* Footer navigation & Save Draft */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onSaveDraft}
            disabled={isPending}
          >
            <Save aria-hidden="true" />
            <span>Save Draft</span>
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {!isFirst && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onBack}
              disabled={isPending}
            >
              <ArrowLeft aria-hidden="true" />
              <span>Previous</span>
            </Button>
          )}
          {!isLast ? (
            <Button type="button" size="sm" onClick={onNext} disabled={isPending}>
              <span>Next</span>
              <ArrowRight aria-hidden="true" />
            </Button>
          ) : (
            <Button type="submit" size="sm" disabled={isSubmitDisabled}>
              {submitLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

interface ReviewSectionProps {
  title: string;
  onEdit: () => void;
  items: Array<{ label: string; value?: string | null }>;
}

export function ReviewSectionCard({ title, onEdit, items }: ReviewSectionProps) {
  return (
    <section className="rounded-xl border bg-muted/20 p-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2 border-b pb-2">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {title}
        </h4>
        <Button type="button" variant="ghost" size="xs" onClick={onEdit}>
          <Edit3 aria-hidden="true" />
          <span>Edit</span>
        </Button>
      </div>
      <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
        {items.map(({ label, value }) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 font-medium [overflow-wrap:anywhere]">
              {value && value.trim() ? (
                value
              ) : (
                <span className="font-normal text-muted-foreground/70">Not provided</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function loadFormDraft<T>(storageKey: string): { step: number; values: Partial<T>; savedAt: string } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { step?: number; values?: Partial<T>; savedAt?: string };
    if (!parsed || typeof parsed !== 'object' || !parsed.values) return null;
    return {
      step: typeof parsed.step === 'number' ? parsed.step : 0,
      values: parsed.values,
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : 'earlier',
    };
  } catch {
    return null;
  }
}

export function saveFormDraft<T>(storageKey: string, step: number, values: T): string {
  const savedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ step, values, savedAt }));
    } catch {
      // Ignore storage quota / private browsing errors
    }
  }
  return savedAt;
}

export function clearFormDraft(storageKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    // Ignore storage errors
  }
}
