'use client';

import Link from 'next/link';
import { AlertTriangle, Clock, Info, Shield, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ElasticScroll } from '@/components/ui/elastic-scroll';
import { SwipeableItem } from '@/components/ui/swipeable-item';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import type { RestroomAlert } from '@/hooks/use-restroom-alerts';
import type { SystemNotification } from './NotificationCenter';

const notificationTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Beirut',
  hour: 'numeric',
  minute: '2-digit',
});

const notificationStyles = {
  error: { Icon: AlertTriangle, iconColor: 'text-red-500', background: 'bg-red-100 dark:bg-red-900/30' },
  security: { Icon: Shield, iconColor: 'text-red-600', background: 'bg-red-100 dark:bg-red-900/30' },
  warning: { Icon: AlertTriangle, iconColor: 'text-amber-500', background: 'bg-amber-100 dark:bg-amber-900/30' },
  info: { Icon: Info, iconColor: 'text-blue-500', background: 'bg-blue-100 dark:bg-blue-900/30' },
  activity: { Icon: Info, iconColor: 'text-blue-500', background: 'bg-blue-100 dark:bg-blue-900/30' },
};

function RestroomIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
      <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" />
      <path d="M7 8h4l-1 6H8l-1-6Z" />
      <path d="M13 8h2l2 4-1 2" />
      <path d="M16 10h2" />
      <path d="M9 14v6" />
      <path d="M11 14v6" />
    </svg>
  );
}

function RestroomNotification({ alert, markingBack, disableMarkBack, onMarkBack, onDismiss }: {
  alert: RestroomAlert;
  markingBack: boolean;
  disableMarkBack: boolean;
  onMarkBack: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="flex items-start gap-3 px-4 py-3 hover:bg-muted/30 transition-colors">
      <div className="flex-shrink-0 mt-0.5">
        <div className="h-8 w-8 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
          <RestroomIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold [overflow-wrap:anywhere]">{alert.participantName}</p>
        <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{alert.committee}</p>
        <div className="flex items-center gap-1 mt-1">
          <Clock className="h-3 w-3 text-red-500" />
          <span className="text-xs font-medium text-red-500">{alert.elapsedLabel}</span>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="mt-2 h-7 text-xs w-full border-green-500/50 text-green-700 dark:text-green-400 hover:bg-green-500/10"
          disabled={disableMarkBack}
          onClick={onMarkBack}
        >
          {markingBack ? 'Updating…' : 'Mark as back'}
        </Button>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6 flex-shrink-0 text-muted-foreground hover:text-foreground -mt-0.5 -mr-1"
        onClick={onDismiss}
        aria-label={`Dismiss restroom alert for ${alert.participantName}`}
      >
        <X className="h-3 w-3" />
      </Button>
    </div>
  );
}

function SystemNotificationRow({ notification, onNavigate, onDismiss }: {
  notification: SystemNotification;
  onNavigate: () => void;
  onDismiss: () => void;
}) {
  const { Icon, iconColor, background } = notificationStyles[notification.type];
  const timeLabel = Number.isFinite(notification.timestamp.getTime()) ? notificationTime.format(notification.timestamp) : '';

  return (
    <div className="flex items-start gap-3 px-4 py-3 hover:bg-muted/30 transition-colors">
      <div className="flex-shrink-0 mt-0.5">
        <div className={`h-8 w-8 rounded-full ${background} flex items-center justify-center`}>
          <Icon className={cn('h-4 w-4', iconColor)} />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold [overflow-wrap:anywhere]">{notification.title}</p>
        <Link href="/log" className="mt-1 block text-xs text-muted-foreground underline" onClick={onNavigate}>
          {notification.message}
        </Link>
        <div className="flex items-center gap-1 mt-1">
          <Clock className="h-3 w-3 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">{timeLabel}</span>
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6 flex-shrink-0 text-muted-foreground hover:text-foreground -mt-0.5 -mr-1"
        onClick={onDismiss}
        aria-label={`Dismiss ${notification.title}`}
      >
        <X className="h-3 w-3" />
      </Button>
    </div>
  );
}

interface NotificationTabsProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  visibleAlerts: RestroomAlert[];
  visibleSystemNotifications: SystemNotification[];
  urgentCount: number;
  markingBack: string | null;
  getAlertKey: (alert: RestroomAlert) => string;
  onMarkBack: (alert: RestroomAlert) => void;
  onDismissRestroom: (alertKey: string) => void;
  onDismissSystem: (id: string) => void;
  onNavigate: () => void;
}

export function NotificationTabs({
  activeTab,
  onTabChange,
  visibleAlerts,
  visibleSystemNotifications,
  urgentCount,
  markingBack,
  getAlertKey,
  onMarkBack,
  onDismissRestroom,
  onDismissSystem,
  onNavigate,
}: NotificationTabsProps) {
  const hasRestroom = visibleAlerts.length > 0;
  const hasSystem = visibleSystemNotifications.length > 0;
  const tabValue = hasRestroom && hasSystem ? activeTab : hasRestroom ? 'restroom' : 'system';

  return (
    <Tabs value={tabValue} onValueChange={onTabChange} className="w-full">
      <TabsList className="w-full justify-start rounded-none border-b bg-transparent p-0 h-auto">
        {hasRestroom && (
          <TabsTrigger
            value="restroom"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-amber-500 data-[state=active]:bg-transparent px-3 py-2"
          >
            <RestroomIcon className="h-3 w-3 mr-1" />
            Restroom ({visibleAlerts.length})
          </TabsTrigger>
        )}
        {hasSystem && (
          <TabsTrigger
            value="system"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-blue-500 data-[state=active]:bg-transparent px-3 py-2"
          >
            {urgentCount > 0 ? (
              <AlertTriangle className="h-3 w-3 mr-1 text-red-500" />
            ) : (
              <Info className="h-3 w-3 mr-1" />
            )}
            System ({visibleSystemNotifications.length})
          </TabsTrigger>
        )}
      </TabsList>

      {hasRestroom && (
        <TabsContent value="restroom" className="mt-0">
          <ElasticScroll className="max-h-80">
            <div className="divide-y">
              {visibleAlerts.map(alert => {
                const key = getAlertKey(alert);
                return (
                  <SwipeableItem key={key} onSwipeDismiss={() => onDismissRestroom(key)}>
                    <RestroomNotification
                      alert={alert}
                      markingBack={markingBack === alert.participantId}
                      disableMarkBack={markingBack !== null}
                      onMarkBack={() => onMarkBack(alert)}
                      onDismiss={() => onDismissRestroom(key)}
                    />
                  </SwipeableItem>
                );
              })}
            </div>
          </ElasticScroll>
        </TabsContent>
      )}

      {hasSystem && (
        <TabsContent value="system" className="mt-0">
          <ElasticScroll className="max-h-80">
            <div className="divide-y">
              {visibleSystemNotifications.map(notification => (
                <SwipeableItem key={notification.id} onSwipeDismiss={() => onDismissSystem(notification.id)}>
                  <SystemNotificationRow
                    notification={notification}
                    onNavigate={onNavigate}
                    onDismiss={() => onDismissSystem(notification.id)}
                  />
                </SwipeableItem>
              ))}
            </div>
          </ElasticScroll>
        </TabsContent>
      )}
    </Tabs>
  );
}
