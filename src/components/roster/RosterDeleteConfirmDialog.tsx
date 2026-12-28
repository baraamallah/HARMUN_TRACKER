'use client';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { HoldToConfirmButton } from '@/components/ui/hold-to-confirm-button';
import { Loader2 } from 'lucide-react';

interface RosterDeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  isDeleting: boolean;
  onConfirm: () => void;
}

export function RosterDeleteConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  isDeleting,
  onConfirm,
}: RosterDeleteConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <HoldToConfirmButton
            onConfirm={onConfirm}
            disabled={isDeleting}
            holdingLabel="Keep holding to delete…"
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Deleting...
              </>
            ) : (
              `Hold: ${confirmLabel}`
            )}
          </HoldToConfirmButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
