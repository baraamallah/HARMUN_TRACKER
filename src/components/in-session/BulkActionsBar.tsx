'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ALL_ATTENDANCE_STATUSES_OPTIONS } from '@/lib/constants';
import type { AttendanceStatus } from '@/types';

export function BulkActionsBar({
  selectedCount,
  totalCount,
  isBulkUpdating,
  onToggleSelectAll,
  onBulkStatusUpdate,
}: {
  selectedCount: number;
  totalCount: number;
  isBulkUpdating: boolean;
  onToggleSelectAll: () => void;
  onBulkStatusUpdate: (status: AttendanceStatus) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 p-2 bg-muted/40 rounded-lg border border-dashed border-muted-foreground/20">
      <div className="flex items-center gap-2 px-2 mr-2 border-r border-muted-foreground/30">
        <Checkbox
          checked={selectedCount > 0 && (selectedCount === totalCount || 'indeterminate')}
          onCheckedChange={onToggleSelectAll}
          aria-label="Select all visible delegates"
        />
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {selectedCount} Selected
        </span>
      </div>
      <div className="flex flex-wrap gap-1">
        {ALL_ATTENDANCE_STATUSES_OPTIONS.map((opt) => (
          <Button
            key={opt.status}
            variant="outline"
            size="sm"
            className="h-8 text-[10px] sm:text-xs px-2 sm:px-3"
            disabled={selectedCount === 0 || isBulkUpdating}
            onClick={() => onBulkStatusUpdate(opt.status)}
          >
            <opt.icon className="mr-1 h-3 w-3 sm:h-4 sm:w-4" />
            {opt.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
