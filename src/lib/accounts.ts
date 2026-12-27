import { getSupabase, requireData } from '@/lib/supabase';
import { getGoogleDriveImageSrc } from '@/lib/utils';
import type { AdminManagedUser, NotificationPreferences, UserRole } from '@/types';
import type { provisionStaffAccountSchema } from '@/lib/form-schemas';
import type { output } from 'zod';

export const defaultNotifications: NotificationPreferences = {
  restroomAlerts: true,
  systemNotifications: true,
  userActivityAlerts: false,
  errorNotifications: true,
  securityAlerts: true,
};

export const ownerPermissions: NonNullable<AdminManagedUser['permissions']> = {
  canEditParticipants: true, canDeleteParticipants: true, canCreateStaff: true, canEditStaff: true,
  canDeleteStaff: true, canAccessAnalytics: true, canManageQRCodes: true, canReceiveNotifications: true,
  canAccessLogs: true, canExportData: true, canManageSessions: true, canViewSystemStatus: true,
};

type AccountRow = {
  id: string; email: string; role: UserRole; display_name: string | null; image_url: string | null;
  committee: string | null; permissions: AdminManagedUser['permissions']; created_at: string; updated_at: string;
  restroom_alerts: boolean | null; system_notifications: boolean | null; user_activity_alerts: boolean | null;
  error_notifications: boolean | null; security_alerts: boolean | null;
};

function toAccount(row: AccountRow): AdminManagedUser {
  return {
    id: row.id, email: row.email, role: row.role, displayName: row.display_name,
    imageUrl: row.image_url ? getGoogleDriveImageSrc(row.image_url) : undefined,
    defaultCommittee: row.committee, permissions: row.role === 'owner' ? ownerPermissions : row.permissions,
    createdAt: row.created_at, updatedAt: row.updated_at,
    notificationPreferences: {
      restroomAlerts: row.restroom_alerts ?? defaultNotifications.restroomAlerts,
      systemNotifications: row.system_notifications ?? defaultNotifications.systemNotifications,
      userActivityAlerts: row.user_activity_alerts ?? defaultNotifications.userActivityAlerts,
      errorNotifications: row.error_notifications ?? defaultNotifications.errorNotifications,
      securityAlerts: row.security_alerts ?? defaultNotifications.securityAlerts,
    },
  };
}

export async function getAccount(id: string, signal?: AbortSignal) {
  const query = getSupabase().from('account_directory').select('*').eq('id', id);
  const row = requireData(await (signal ? query.abortSignal(signal) : query).maybeSingle<AccountRow>());
  return row ? toAccount(row) : null;
}

export async function getManagedAccounts(signal?: AbortSignal) {
  const query = getSupabase().from('account_directory').select('*').neq('role', 'owner').order('email');
  const rows = requireData(await (signal ? query.abortSignal(signal) : query).returns<AccountRow[]>());
  return (rows ?? []).map(toAccount);
}

export async function assignAccountRole(account: {
  authUid: string; email: string; role: 'admin' | 'session_manager' | 'security'; defaultCommittee?: string;
  displayName?: string; permissions: AdminManagedUser['permissions'];
}) {
  requireData(await getSupabase().rpc('assign_account_role', {
    p_account_id: account.authUid.trim(), p_email: account.email.trim(), p_role: account.role,
    p_committee: account.role === 'session_manager' ? account.defaultCommittee || null : null,
    p_display_name: account.displayName ?? null, p_permissions: account.permissions ?? {},
  }));
}

export async function provisionStaffAccount(account: output<typeof provisionStaffAccountSchema>) {
  const { data, error } = await getSupabase().auth.getSession();
  if (error || !data.session) throw new Error('Sign in again to create a staff account.');
  const response = await fetch('/api/owner/staff-accounts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
    body: JSON.stringify(account),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(typeof result?.error === 'string' ? result.error : 'Could not create the staff account. Check the account directory before retrying.');
  }
}

export async function revokeAccountRole(id: string) {
  requireData(await getSupabase().rpc('revoke_account_role', { p_account_id: id }));
}

export async function updateAccountProfile(id: string, displayName: string, imageUrl: string) {
  requireData(await getSupabase().from('account_profiles').update({ display_name: displayName, image_url: imageUrl }).eq('id', id).select('id').single());
}

export async function saveNotificationPreferences(id: string, preferences: NotificationPreferences) {
  requireData(await getSupabase().from('notification_preferences').upsert({
    account_id: id, restroom_alerts: preferences.restroomAlerts, system_notifications: preferences.systemNotifications,
    user_activity_alerts: preferences.userActivityAlerts, error_notifications: preferences.errorNotifications,
    security_alerts: preferences.securityAlerts,
  }));
}
