'use client';

import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { FileSpreadsheet, Loader2 } from 'lucide-react';

interface ExportExcelDialogFooterProps {
  isExporting: boolean;
  onCancel: () => void;
  onExport: () => void;
}

export function ExportExcelDialogFooter({
  isExporting,
  onCancel,
  onExport,
}: ExportExcelDialogFooterProps) {
  return (
    <DialogFooter>
      <Button variant="outline" onClick={onCancel} disabled={isExporting}>
        Cancel
      </Button>
      <Button onClick={onExport} disabled={isExporting}>
        {isExporting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Exporting...
          </>
        ) : (
          <>
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            Export
          </>
        )}
      </Button>
    </DialogFooter>
  );
}
