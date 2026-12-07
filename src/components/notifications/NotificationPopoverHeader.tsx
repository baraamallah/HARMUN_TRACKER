'use client';

import { Bell, Shield, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { UserRole } from '@/types';

const DEVICE_STATUS_LABELS: Record<'unavailable' | 'blocked' | 'on' | 'off', string> = {
  blocked: 'Blocked in browser settings',
  unavailable: 'Unavailable in this browser',
  on: 'On while the workspace is connected',
  off: 'Off',
};

interface NotificationPopoverHeaderProps {
  totalCount: number;
  urgentCount: number;
  effectiveRole: UserRole | null | undefined;
  deviceStatus: 'unavailable' | 'blocked' | 'on' | 'off';
  devicePending: boolean;
  deviceFeedback: string;
  onToggleDevice: () => void;
  onClearAll: () => void;
}

export function NotificationPopoverHeader({
  totalCount,
  urgentCount,
  effectiveRole,
  deviceStatus,
  devicePending,
  deviceFeedback,
  onToggleDevice,
  onClearAll,
}: NotificationPopoverHeaderProps) {
  const canToggleDevice = deviceStatus === 'on' || deviceStatus === 'off';
  const toggleLabel = devicePending ? 'Updating…' : deviceStatus === 'on' ? 'Turn off' : 'Enable pop-ups';

  return (
    <>
      <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/40">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-primary" />
          <span className="font-semibold text-sm">Notifications</span>
          {totalCount > 0 && (
            <Badge variant={urgentCount > 0 ? 'destructive' : 'secondary'} className="h-5 px-1.5 text-[10px]">
              {totalCount}
            </Badge>
          )}
          {effectiveRole === 'owner' && (
            <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
              <Shield className="h-2 w-2 mr-0.5" />Owner
            </Badge>
          )}
        </div>
        {totalCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs text-muted-foreground hover:text-foreground"
            onClick={onClearAll}
          >
            <Trash2 className="h-3 w-3 mr-1" />
            Clear all
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <div>
          <p className="text-sm font-medium">Device alerts</p>
          <p className="text-xs text-muted-foreground">{DEVICE_STATUS_LABELS[deviceStatus]}</p>
        </div>
        {canToggleDevice && (
          <Button variant="outline" size="sm" disabled={devicePending} onClick={onToggleDevice}>
            {toggleLabel}
          </Button>
        )}
        {deviceFeedback && <p role="status" className="w-full text-xs text-muted-foreground">{deviceFeedback}</p>}
      </div>
    </>
  );
}
