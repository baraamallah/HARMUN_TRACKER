'use client';

import * as React from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { buttonVariants } from '@/components/ui/button-variants';
import { cn } from '@/lib/utils';

interface UnsavedChangesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDiscard: () => void;
  title?: string;
  description?: string;
  stayLabel?: string;
  discardLabel?: string;
  storageKey?: string;
}

export function shouldSkipUnsavedWarning(storageKey: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

export function UnsavedChangesDialog({
  open,
  onOpenChange,
  onDiscard,
  title = 'Unsaved changes',
  description = 'You have unsaved edits that will be lost if you leave this form. Do you want to discard them?',
  stayLabel = 'Stay',
  discardLabel = 'Discard',
  storageKey = 'harmun:skip-unsaved-warning',
}: UnsavedChangesDialogProps) {
  const [dontAskAgain, setDontAskAgain] = React.useState(false);
  const checkboxId = React.useId();

  function handleDiscard() {
    if (dontAskAgain && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(storageKey, '1');
      } catch {
        // Ignore storage errors (private browsing, etc.)
      }
    }
    onOpenChange(false);
    onDiscard();
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="gap-0 overflow-hidden rounded-2xl border bg-muted/40 p-2 sm:max-w-md">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <AlertDialogHeader className="space-y-3 text-left">
            <div className="flex items-start gap-3">
              <span
                className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-50 text-amber-600 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-400"
                aria-hidden="true"
              >
                <AlertTriangle className="size-4" />
              </span>
              <div className="min-w-0 space-y-1">
                <AlertDialogTitle className="text-base font-semibold">
                  {title}
                </AlertDialogTitle>
                <AlertDialogDescription className="text-sm leading-relaxed text-muted-foreground">
                  {description}
                </AlertDialogDescription>
              </div>
            </div>
          </AlertDialogHeader>

          <div className="mt-4 flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2.5">
            <Checkbox
              id={checkboxId}
              checked={dontAskAgain}
              onCheckedChange={(checked) => setDontAskAgain(checked === true)}
            />
            <Label
              htmlFor={checkboxId}
              className="cursor-pointer text-xs font-medium text-muted-foreground"
            >
              Do not ask again
            </Label>
          </div>
        </div>

        <AlertDialogFooter className="mt-2 flex-row items-center justify-end gap-2 px-1 pb-1 pt-1">
          <AlertDialogCancel className="mt-0">{stayLabel}</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDiscard}
            className={cn(buttonVariants({ variant: 'destructive' }), 'mt-0')}
          >
            {discardLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
