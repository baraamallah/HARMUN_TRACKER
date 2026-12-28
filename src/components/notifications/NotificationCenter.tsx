'use client';

import * as React from 'react';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { useDeviceAlerts, type AlertNotice } from '@/hooks/use-device-alerts';
import { logUserAction } from '@/lib/logging';
import type { RestroomAlert } from '@/hooks/use-restroom-alerts';
import type { NotificationPreferences, UserRole } from '@/types';
import { NotificationPopoverHeader } from './NotificationPopoverHeader';
import { NotificationTabs } from './NotificationTabs';

export interface SystemNotification {
  id: string;
  type: 'info' | 'warning' | 'error' | 'security' | 'activity';
  title: string;
  message: string;
  timestamp: Date;
}

interface NotificationCenterProps {
  alerts: RestroomAlert[];
  systemNotifications?: SystemNotification[];
  onMarkBack: (participantId: string) => Promise<boolean>;
  userRole?: UserRole;
  permissions?: {
    canReceiveNotifications?: boolean;
    canAccessLogs?: boolean;
    canViewSystemStatus?: boolean;
  };
  notificationPreferences?: NotificationPreferences;
}

const EMPTY_SYSTEM_NOTIFICATIONS: SystemNotification[] = [];

function getAlertKey(alert: RestroomAlert): string {
  return `${alert.participantId}:${alert.startTime.getTime()}`;
}

function canUserAccessNotifications(
  role: UserRole | null | undefined,
  permissions?: NotificationCenterProps['permissions'],
): boolean {
  if (role === 'owner') return true;
  if (role === 'admin' || role === 'session_manager') {
    return permissions?.canReceiveNotifications === true;
  }
  return false;
}

function isNotificationAllowed(
  notification: SystemNotification,
  preferences?: NotificationPreferences,
): boolean {
  if (!preferences) return true;
  if (notification.type === 'info' || notification.type === 'warning') return Boolean(preferences.systemNotifications);
  if (notification.type === 'activity') return Boolean(preferences.userActivityAlerts);
  if (notification.type === 'error') return Boolean(preferences.errorNotifications);
  if (notification.type === 'security') return Boolean(preferences.securityAlerts);
  return true;
}

function buildDeviceNotices(
  visibleSystemNotifications: SystemNotification[],
  visibleAlerts: RestroomAlert[],
): AlertNotice[] {
  return [
    ...visibleSystemNotifications.map(item => ({
      key: 'system:' + item.id,
      title: 'HARMUN system alert',
      desktopBody: 'Open the workspace to review a system alert.',
      description: item.title,
    })),
    ...visibleAlerts.map(alert => ({
      key: 'restroom:' + getAlertKey(alert),
      title: 'Restroom break exceeded the limit',
      desktopBody: 'Open the workspace to review attendance.',
      description: `${alert.participantName} · ${alert.elapsedLabel}`,
    })),
  ];
}

export function NotificationCenter({
  alerts,
  systemNotifications = EMPTY_SYSTEM_NOTIFICATIONS,
  onMarkBack,
  userRole,
  permissions,
  notificationPreferences,
}: NotificationCenterProps) {
  const { userAppRole, permissions: authPermissions, loggedInUser } = useAuth();
  const [dismissed, setDismissed] = React.useState<Set<string>>(() => new Set());
  const [systemDismissed, setSystemDismissed] = React.useState<Set<string>>(() => new Set());
  const [isOpen, setIsOpen] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState('restroom');
  const [markingBack, setMarkingBack] = React.useState<string | null>(null);

  const effectiveRole = userRole || userAppRole;
  const effectivePermissions = permissions || authPermissions;
  const canAccessNotifications = canUserAccessNotifications(effectiveRole, effectivePermissions);

  const visibleAlerts = React.useMemo(() => {
    if (!canAccessNotifications || notificationPreferences?.restroomAlerts === false) return [];
    return alerts.filter(alert => !dismissed.has(getAlertKey(alert)));
  }, [alerts, dismissed, canAccessNotifications, notificationPreferences]);

  const visibleSystemNotifications = React.useMemo(() => {
    if (!canAccessNotifications) return [];
    return systemNotifications.filter(
      notification => !systemDismissed.has(notification.id) && isNotificationAllowed(notification, notificationPreferences),
    );
  }, [systemNotifications, systemDismissed, canAccessNotifications, notificationPreferences]);

  const totalCount = visibleAlerts.length + visibleSystemNotifications.length;
  const urgentCount = visibleSystemNotifications.filter(n => n.type === 'error' || n.type === 'security').length;
  const notices = React.useMemo(
    () => buildDeviceNotices(visibleSystemNotifications, visibleAlerts),
    [visibleSystemNotifications, visibleAlerts],
  );
  const device = useDeviceAlerts(loggedInUser?.id ?? '', notices, canAccessNotifications);

  React.useEffect(() => {
    if (new URLSearchParams(window.location.search).get('notifications') === '1') setIsOpen(true);
  }, []);

  const handleDismissRestroom = React.useCallback(async (id: string) => {
    setDismissed(prev => {
      const currentIds = new Set(alerts.map(getAlertKey));
      const next = new Set([...prev].filter(existing => currentIds.has(existing)));
      next.add(id);
      return next;
    });
    await logUserAction('dismiss_restroom_alert', 'notification', id);
  }, [alerts]);

  const handleDismissSystem = React.useCallback(async (id: string) => {
    setSystemDismissed(prev => new Set([...prev, id]));
    await logUserAction('dismiss_system_notification', 'notification', id);
  }, []);

  const handleClearAll = React.useCallback(async () => {
    setDismissed(new Set(alerts.map(getAlertKey)));
    await logUserAction('clear_all_restroom_alerts', 'notification');
    setSystemDismissed(new Set(systemNotifications.map(n => n.id)));
    await logUserAction('clear_all_system_notifications', 'notification');
  }, [alerts, systemNotifications]);

  if (!canAccessNotifications) {
    return null;
  }

  const handleMarkBack = async (alert: RestroomAlert) => {
    setMarkingBack(alert.participantId);
    try {
      if (await onMarkBack(alert.participantId)) void handleDismissRestroom(getAlertKey(alert));
    } finally {
      setMarkingBack(null);
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-10 w-10 sm:h-9 sm:w-9"
          aria-label={`Notifications${totalCount > 0 ? ` (${totalCount} total)` : ''}`}
        >
          <Bell className="h-6 w-6 sm:h-5 sm:w-5" />
          {totalCount > 0 && (
            <span
              className={cn(
                'absolute top-0 right-0 flex h-4.5 w-4.5 items-center justify-center rounded-full text-[10px] font-bold text-white ring-2 ring-background',
                urgentCount > 0 ? 'bg-red-700' : 'bg-amber-700',
              )}
            >
              {totalCount > 9 ? '9+' : totalCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[calc(100vw-1rem)] sm:w-96 max-h-[var(--radix-popover-content-available-height)] overflow-y-auto p-0 shadow-2xl border-2"
      >
        <NotificationPopoverHeader
          totalCount={totalCount}
          urgentCount={urgentCount}
          effectiveRole={effectiveRole}
          deviceStatus={device.status}
          devicePending={device.pending}
          deviceFeedback={device.feedback}
          onToggleDevice={device.toggle}
          onClearAll={() => { void handleClearAll(); }}
        />
        {totalCount === 0 ? (
          <div className="animate-empty-state flex flex-col items-center justify-center py-10 text-center px-4">
            <Bell className="h-8 w-8 text-muted-foreground/30 mb-2" />
            <p className="text-sm text-muted-foreground">No notifications</p>
          </div>
        ) : (
          <NotificationTabs
            activeTab={activeTab}
            onTabChange={setActiveTab}
            visibleAlerts={visibleAlerts}
            visibleSystemNotifications={visibleSystemNotifications}
            urgentCount={urgentCount}
            markingBack={markingBack}
            getAlertKey={getAlertKey}
            onMarkBack={(alert) => { void handleMarkBack(alert); }}
            onDismissRestroom={(key) => { void handleDismissRestroom(key); }}
            onDismissSystem={(id) => { void handleDismissSystem(id); }}
            onNavigate={() => setIsOpen(false)}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}
