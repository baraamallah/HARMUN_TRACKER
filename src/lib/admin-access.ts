import type { AdminManagedUser } from '@/types';

export const roleLabels = {
  admin: 'Administrator',
  session_manager: 'Committee chair (Session manager)',
  security: 'Security team (Check-in & QR)',
} as const;

export const permissionGroups = [
  { label: 'Participants and check-in', options: [
    ['canEditParticipants', 'Edit participant records'],
    ['canDeleteParticipants', 'Delete participant records'],
    ['canManageQRCodes', 'Manage QR codes'],
  ] },
  { label: 'Staff roster', options: [
    ['canCreateStaff', 'Add staff records'],
    ['canEditStaff', 'Edit staff records'],
    ['canDeleteStaff', 'Delete staff records'],
  ] },
  { label: 'Monitoring and reporting', options: [
    ['canAccessAnalytics', 'View analytics'],
    ['canAccessLogs', 'Read the activity log'],
    ['canReceiveNotifications', 'Receive workspace alerts'],
  ] },
] as const;

export function enabledPermissionLabels(account: Pick<AdminManagedUser, 'role' | 'permissions'>) {
  if (account.role === 'security') return ['Check-in and QR scanning only'];
  if (account.role === 'session_manager') return account.permissions?.canReceiveNotifications ? ['Receive workspace alerts'] : [];
  return permissionGroups.flatMap(group => group.options.filter(([key]) => account.permissions?.[key]).map(([, label]) => label));
}
