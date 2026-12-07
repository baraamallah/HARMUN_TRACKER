'use client';

import * as React from 'react';

interface ToastFn {
  (args: { title: string; description: string; variant?: 'default' | 'destructive' }): unknown;
}

interface UseRosterBulkActionsOptions<TStatus extends string> {
  selectedIds: string[];
  clearSelection: () => void;
  entityLabel: string;
  onRefresh: () => void;
  toast: ToastFn;
  updateStatus: (ids: string[], status: TStatus) => Promise<unknown>;
  deleteEntries: (ids: string[]) => Promise<unknown>;
  clearOnStatusError?: boolean;
}

export function useRosterBulkActions<TStatus extends string>({
  selectedIds,
  clearSelection,
  entityLabel,
  onRefresh,
  toast,
  updateStatus,
  deleteEntries,
  clearOnStatusError = false,
}: UseRosterBulkActionsOptions<TStatus>) {
  const [isBulkUpdating, setIsBulkUpdating] = React.useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = React.useState(false);
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = React.useState(false);

  const handleBulkStatusUpdate = async (status: TStatus) => {
    if (selectedIds.length === 0) return;
    setIsBulkUpdating(true);
    try {
      await updateStatus(selectedIds, status);
      onRefresh();
      toast({
        title: 'Bulk Update Successful',
        description: `${selectedIds.length} ${entityLabel} updated to ${status}.`,
      });
      if (!clearOnStatusError) {
        clearSelection();
      }
    } catch (error: unknown) {
      console.error(`Bulk ${entityLabel} update failed:`, error);
      toast({
        title: 'Bulk Update Failed',
        description: error instanceof Error ? error.message : 'Bulk update failed.',
        variant: 'destructive',
      });
    } finally {
      setIsBulkUpdating(false);
      if (clearOnStatusError) {
        clearSelection();
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setIsBulkDeleting(true);
    try {
      await deleteEntries(selectedIds);
      onRefresh();
      toast({
        title: 'Bulk Delete Successful',
        description: `${selectedIds.length} ${entityLabel} deleted.`,
      });
      clearSelection();
    } catch (error: unknown) {
      console.error(`Bulk ${entityLabel} delete failed:`, error);
      toast({
        title: 'Bulk Delete Failed',
        description: error instanceof Error ? error.message : 'Bulk delete failed.',
        variant: 'destructive',
      });
    } finally {
      setIsBulkDeleting(false);
      setIsBulkDeleteConfirmOpen(false);
    }
  };

  return {
    isBulkUpdating,
    isBulkDeleting,
    isBulkDeleteConfirmOpen,
    setIsBulkDeleteConfirmOpen,
    handleBulkStatusUpdate,
    handleBulkDelete,
  };
}
