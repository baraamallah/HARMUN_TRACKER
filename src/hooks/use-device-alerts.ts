'use client';

import { useEffect, useRef, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { getActiveAppWorker } from '@/lib/app-worker';

export interface AlertNotice {
  key: string;
  title: string;
  desktopBody: string;
  description: string;
}

type AlertStatus = 'unavailable' | 'blocked' | 'on' | 'off';
const preferenceEvent = 'harmun-device-alert-preference';
const notificationTag = 'harmun-workspace-alert';
const preferenceKey = (accountId: string) => 'harmun-device-alerts-' + accountId;

export async function deliverDeviceAlert(accountId: string, title: string, body: string) {
  if (!accountId || !('Notification' in window) || !('serviceWorker' in navigator) ||
      Notification.permission !== 'granted' || localStorage.getItem(preferenceKey(accountId)) !== 'on') return;
  const registration = await navigator.serviceWorker.getRegistration('/');
  if (!registration?.active || Notification.permission !== 'granted' || localStorage.getItem(preferenceKey(accountId)) !== 'on') return;
  await registration.showNotification(title, { body, icon: '/icon-192.png', tag: notificationTag });
}

export function useDeviceAlertPreference(accountId: string, enabled: boolean) {
  const [status, setStatus] = useState<AlertStatus>('unavailable');
  const [feedback, setFeedback] = useState('');
  const [pending, setPending] = useState(false);
  const changing = useRef(false);
  const preference = preferenceKey(accountId);

  useEffect(() => {
    function refresh() {
      if (!enabled || !accountId || !('Notification' in window) || !('serviceWorker' in navigator) || !window.isSecureContext) {
        setStatus('unavailable');
        return;
      }
      try {
        if (Notification.permission === 'denied') setStatus('blocked');
        else setStatus(Notification.permission === 'granted' && localStorage.getItem(preference) === 'on' ? 'on' : 'off');
      } catch {
        setStatus('unavailable');
      }
    }
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener(preferenceEvent, refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener(preferenceEvent, refresh);
    };
  }, [accountId, enabled, preference]);

  async function toggle() {
    if (!enabled || !accountId || changing.current || (status !== 'on' && status !== 'off')) return;
    changing.current = true;
    setPending(true);
    setFeedback('');
    function report(message: string) {
      setFeedback(message);
      return message;
    }
    try {
      if (status === 'on') {
        localStorage.removeItem(preference);
        window.dispatchEvent(new Event(preferenceEvent));
        const registration = await navigator.serviceWorker.getRegistration('/');
        const delivered = await registration?.getNotifications({ tag: notificationTag });
        delivered?.forEach(notification => notification.close());
        return report('Device alerts are off.');
      }
      const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (permission !== 'granted') {
        window.dispatchEvent(new Event(preferenceEvent));
        return report(permission === 'denied' ? 'Notifications are blocked in your browser settings.' : 'Allow browser notifications to turn on device alerts.');
      }
      await getActiveAppWorker();
      localStorage.setItem(preference, 'on');
      window.dispatchEvent(new Event(preferenceEvent));
      return report('Device alerts are on while the workspace is connected.');
    } catch {
      return report('Could not start device alerts. Check that you’re online and try again.');
    } finally {
      changing.current = false;
      setPending(false);
    }
  }

  return { status, feedback, pending, toggle };
}

export function useDeviceAlerts(accountId: string, notices: AlertNotice[], enabled: boolean) {
  const { toast } = useToast();
  const preference = useDeviceAlertPreference(accountId, enabled);
  const [deliveryError, setDeliveryError] = useState('');
  const seen = useRef(new Set<string>());

  useEffect(() => { seen.current.clear(); }, [accountId]);

  useEffect(() => {
    if (!enabled) return;
    const fresh = notices.filter(notice => !seen.current.has(notice.key));
    fresh.forEach(notice => seen.current.add(notice.key));
    if (!fresh.length) return;
    const latest = fresh[0];
    const multiple = fresh.length > 1;
    const title = multiple ? `${fresh.length} new workspace alerts` : latest.title;
    if (document.visibilityState === 'visible') {
      toast({ title, description: multiple ? 'Open Notifications to review them.' : latest.description });
    }
    void deliverDeviceAlert(accountId, title, multiple ? 'Open HARMUN to review your alerts.' : latest.desktopBody).catch(() => {
      setDeliveryError('Device delivery failed. Alerts still appear here.');
      window.dispatchEvent(new CustomEvent('harmun-diagnostic', { detail: 'Desktop notifications' }));
    });
  }, [accountId, enabled, notices, toast]);

  return { ...preference, feedback: preference.feedback || deliveryError };
}
