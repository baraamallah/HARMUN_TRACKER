'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { CheckCircle, Loader2, UploadCloud } from 'lucide-react';
import { StepProgress, type StepItem } from '@/components/ui/step-progress';

export type RosterImportStep = 'upload' | 'preview' | 'importing' | 'complete';

const IMPORT_STEPS: readonly StepItem[] = [
  { id: 'upload', label: 'Upload' },
  { id: 'preview', label: 'Preview' },
  { id: 'importing', label: 'Import' },
  { id: 'complete', label: 'Done' },
];

const STEP_INDEX: Record<RosterImportStep, number> = {
  upload: 0,
  preview: 1,
  importing: 2,
  complete: 3,
};

interface RosterImportDialogShellProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  step: RosterImportStep;
  triggerLabel: string;
  uploadTitle: string;
  isProcessing: boolean;
  onClose: () => void;
  onBack: () => void;
  onConfirmImport: () => void;
  children: React.ReactNode;
}

function getStepTitle(step: RosterImportStep, uploadTitle: string): string {
  switch (step) {
    case 'upload':
      return uploadTitle;
    case 'preview':
      return 'Preview & Confirm Import';
    case 'importing':
      return 'Import in Progress';
    case 'complete':
      return 'Import Successful';
  }
}

export function RosterImportDialogShell({
  isOpen,
  onOpenChange,
  step,
  triggerLabel,
  uploadTitle,
  isProcessing,
  onClose,
  onBack,
  onConfirmImport,
  children,
}: RosterImportDialogShellProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <UploadCloud className="mr-2 h-4 w-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {getStepTitle(step, uploadTitle)}
          </DialogTitle>
        </DialogHeader>
        <StepProgress steps={IMPORT_STEPS} currentIndex={STEP_INDEX[step]} className="py-1" />
        <div key={step} className="animate-content-fade">
          {children}
        </div>
        <DialogFooter className="mt-4">
          {step === 'upload' && (
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
          )}
          {step === 'preview' && (
            <>
              <Button type="button" variant="outline" onClick={onBack} disabled={isProcessing}>
                Back
              </Button>
              <Button onClick={onConfirmImport} disabled={isProcessing}>
                {isProcessing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Confirm &amp; Import
                  </>
                )}
              </Button>
            </>
          )}
          {step === 'complete' && (
            <Button type="button" onClick={onClose}>
              Done
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
