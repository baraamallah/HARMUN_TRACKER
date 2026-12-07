'use client';

import type { MouseEvent } from 'react';
import { Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

interface AdminDirectoryListProps {
  label: string;
  item: string;
  entries: string[];
  hasData: boolean;
  loading: boolean;
  loadError: string | null;
  search: string;
  pending: boolean;
  target: string | null;
  dialogError: string;
  onRetry: () => void;
  onRequestRemove: (entry: string, trigger: HTMLButtonElement) => void;
  onDialogOpenChange: (open: boolean) => void;
  onDialogCloseAutoFocus: (event: Event) => void;
  onConfirmRemove: () => void;
}

export function AdminDirectoryList({
  label,
  item,
  entries,
  hasData,
  loading,
  loadError,
  search,
  pending,
  target,
  dialogError,
  onRetry,
  onRequestRemove,
  onDialogOpenChange,
  onDialogCloseAutoFocus,
  onConfirmRemove,
}: AdminDirectoryListProps) {
  const lowerLabel = label.toLowerCase();

  function handleRemoveClick(entry: string) {
    return (event: MouseEvent<HTMLButtonElement>) => {
      onRequestRemove(entry, event.currentTarget);
    };
  }

  return (
    <>
      {loadError && (
        <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
          <p role="alert" className="text-sm text-muted-foreground">
            {hasData ? 'Directory updates interrupted' : `Could not load ${lowerLabel}`}
          </p>
          <Button type="button" size="sm" variant="outline" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}

      {loading && (
        <p role="status" className="px-1 text-sm text-muted-foreground">
          Loading {lowerLabel}…
        </p>
      )}
      {hasData && entries.length === 0 && (
        <p className="rounded-lg border border-dashed px-3 py-4 text-sm text-muted-foreground">
          {search.trim() ? 'No matching entries' : `No ${lowerLabel} added`}
        </p>
      )}

      <AlertDialog open={target !== null} onOpenChange={onDialogOpenChange}>
        {entries.length > 0 && (
          <ul aria-label={label} className="max-h-64 divide-y overflow-y-auto rounded-lg border">
            {entries.map((entry) => (
              <li key={entry} className="flex min-h-11 items-center gap-2 px-3 hover:bg-muted/50">
                <span className="min-w-0 flex-1 break-words text-sm">{entry}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                  aria-label={`Remove ${item} ${entry}`}
                  aria-haspopup="dialog"
                  disabled={pending}
                  onClick={handleRemoveClick(entry)}
                >
                  <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <AlertDialogContent onCloseAutoFocus={onDialogCloseAutoFocus}>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {item}?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove “{target}” from the available directory options. Review any participant or staff records assigned to
              it before removing it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {dialogError && (
            <p role="alert" className="text-sm text-destructive">
              {dialogError}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button type="button" variant="destructive" disabled={pending || !target} onClick={onConfirmRemove}>
              {pending ? 'Removing…' : 'Remove entry'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
