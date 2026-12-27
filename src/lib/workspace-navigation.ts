import { Home, CalendarDays, Gavel, Users2, QrCode, Clipboard, BarChart, ShieldCheck, ScrollText, Settings2, type LucideIcon } from 'lucide-react';
import type { AdminManagedUser, UserRole } from '../types';

export const workspaceNavGroups = ['Conference', 'Check-in', 'Administration'] as const;

interface NavItem {
  group: typeof workspaceNavGroups[number];
  href: string;
  icon: LucideIcon;
  label: string;
}

const baseNavItems: NavItem[] = [
  { group: 'Conference', href: '/', icon: Home, label: 'Attendance' },
  { group: 'Conference', href: '/in-session', icon: CalendarDays, label: 'Committee sessions' },
  { group: 'Conference', href: '/session/setup', icon: Gavel, label: 'Chair console' },
  { group: 'Conference', href: '/staff', icon: Users2, label: 'Staff' },
  { group: 'Check-in', href: '/checkin', icon: QrCode, label: 'Check-in' },
  { group: 'Check-in', href: '/staff-checkin', icon: Clipboard, label: 'Staff check-in' },
];

const adminNavItems: NavItem[] = [
  { group: 'Administration', href: '/qr-management', icon: QrCode, label: 'QR codes' },
  { group: 'Administration', href: '/superior-admin/analytics', icon: BarChart, label: 'Analytics' },
];

const ownerOnlyNavItems: NavItem[] = [
  { group: 'Administration', href: '/superior-admin', icon: ShieldCheck, label: 'Administration' },
];

export function workspaceNavItems(userAppRole: UserRole | null, permissions?: Partial<NonNullable<AdminManagedUser['permissions']>>) {
  if (userAppRole === 'security') return [baseNavItems[4], baseNavItems[5]];
  if (userAppRole === 'session_manager') return [baseNavItems[1], baseNavItems[2], baseNavItems[4]];

  const items: NavItem[] = [...baseNavItems];
  if (userAppRole === 'owner') {
    items.push(...adminNavItems);
    items.push(...ownerOnlyNavItems);
  } else if (userAppRole === 'admin') {
    if (permissions?.canManageQRCodes) items.push(adminNavItems[0]);
    if (permissions?.canAccessAnalytics) items.push(adminNavItems[1]);
  } else {
    return [];
  }

  if (userAppRole === 'owner' || permissions?.canAccessLogs) items.push({ group: 'Administration', href: '/log', icon: ScrollText, label: 'Activity log' });
  if (userAppRole === 'owner') items.push(
    { group: 'Administration', href: '/superior-admin/admin-management', icon: Users2, label: 'Administrators' },
    { group: 'Administration', href: '/superior-admin/system-settings', icon: Settings2, label: 'Settings' }
  );
  return items;
}

export function activeWorkspacePath(pathname: string) {
  if (pathname.startsWith('/participants/')) return '/';
  if (pathname.startsWith('/staff/')) return '/staff';
  if (pathname.startsWith('/session/')) return '/session/setup';
  return pathname;
}

export function defaultWorkspacePath(role: UserRole | null): string {
  if (role === 'security') return '/checkin';
  if (role === 'session_manager') return '/session/live';
  return '/';
}
