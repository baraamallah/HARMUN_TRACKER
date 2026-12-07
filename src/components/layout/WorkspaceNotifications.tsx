'use client';

import * as React from 'react';
import { NotificationCenter, type SystemNotification } from '@/components/notifications/NotificationCenter';
import { useConferenceSettings } from '@/hooks/use-conference-settings';
import { useParticipantRoster } from '@/hooks/use-live-collection';
import { useLiveData } from '@/hooks/use-live-data';
import { useRestroomAlerts } from '@/hooks/use-restroom-alerts';
import { useToast } from '@/hooks/use-toast';
import { setParticipantAttendance } from '@/lib/actions';
import { logger } from '@/lib/logging';
import type { AdminManagedUser, NotificationPreferences, SystemLog, UserRole } from '@/types';

const NOTIFICATION_TITLES: Record<SystemNotification['type'], string> = {
  security: 'Security activity',
  error: 'Workspace error',
  warning: 'Workspace warning',
  activity: 'User activity',
  info: 'System update',
};

function loadNotificationActivity(signal: AbortSignal) {
  return logger.getLogs({ limit: 25, startDate: new Date(Date.now() - 3_600_000), signal });
}

function resolveNotificationType(
  item: SystemLog,
  includeUserActivity: boolean,
): SystemNotification['type'] | null {
  if (item.category === 'security') return 'security';
  if (item.level === 'error' || item.category === 'error') return 'error';
  if (item.level === 'warning') return 'warning';
  if (item.category === 'system_event') return 'info';
  if (includeUserActivity && item.category === 'user_action' && item.resourceType !== 'notification') {
    return 'activity';
  }
  return null;
}

function mapLogsToNotifications(logs: SystemLog[], includeUserActivity: boolean): SystemNotification[] {
  return logs.flatMap<SystemNotification>((item) => {
    const type = resolveNotificationType(item, includeUserActivity);
    if (!type) return [];
    return [{
      id: item.id,
      timestamp: new Date(item.timestamp),
      type,
      title: NOTIFICATION_TITLES[type],
      message: 'Open the activity log for details.',
    }];
  });
}

interface WorkspaceNotificationsProps {
  userId: string;
  userRole: UserRole;
  permissions: AdminManagedUser['permissions'];
  notificationPreferences?: NotificationPreferences;
}

export function WorkspaceNotifications({
  userId,
  userRole,
  permissions,
  notificationPreferences,
}: WorkspaceNotificationsProps) {
  const { toast } = useToast();
  const trackRestroomAlerts = notificationPreferences?.restroomAlerts !== false;
  const canReadActivity = userRole === 'owner' || permissions?.canAccessLogs === true;

  const roster = useParticipantRoster(trackRestroomAlerts);
  const { currentDay, restroomThreshold } = useConferenceSettings(true);
  const adminAlerts = useRestroomAlerts(roster.items, currentDay ? restroomThreshold * 60_000 : Infinity);
  const activity = useLiveData(loadNotificationActivity, 'workspace', canReadActivity);

  const systemNotifications = React.useMemo(
    () => mapLogsToNotifications(activity.data ?? [], Boolean(notificationPreferences?.userActivityAlerts)),
    [activity.data, notificationPreferences?.userActivityAlerts],
  );

  const handleMarkBack = async (participantId: string) => {
    const participant = roster.items.find(person => person.id === participantId);
    if (!participant) return false;
    try {
      await setParticipantAttendance([participantId], 'Present', 'status', participant.day);
      roster.refresh();
      toast({ title: 'Participant returned', description: 'Status updated to Present.' });
      return true;
    } catch (error) {
      toast({
        title: 'Could not update attendance',
        description: error instanceof Error ? error.message : undefined,
        variant: 'destructive',
      });
      window.dispatchEvent(new CustomEvent('harmun-diagnostic', { detail: 'Attendance update' }));
      return false;
    }
  };

  return (
    <NotificationCenter
      key={userId}
      alerts={adminAlerts}
      systemNotifications={systemNotifications}
      onMarkBack={handleMarkBack}
      userRole={userRole}
      permissions={permissions}
      notificationPreferences={notificationPreferences}
    />
  );
}
