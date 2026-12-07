'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';

export function QrGenerationProgressDialog({
  open,
  progress,
  status,
}: {
  open: boolean;
  progress: number;
  status: string;
}) {
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        className="sm:max-w-md"
        onInteractOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Generating QR Codes</DialogTitle>
          <DialogDescription>
            Please wait while we prepare your high-quality labeled QR codes.
          </DialogDescription>
        </DialogHeader>
        <div className="py-6 space-y-4">
          <Progress value={progress} className="h-4" />
          <p className="text-sm text-center text-muted-foreground font-medium animate-pulse">
            {status || 'Working...'} {Math.round(progress)}%
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
