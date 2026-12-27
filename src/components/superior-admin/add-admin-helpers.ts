import type { input, output } from 'zod';
import { assignAccountRole, provisionStaffAccount } from '@/lib/accounts';
import { initialStaffPasswordSchema, workspaceAccountSchema } from '@/lib/form-schemas';
import type { AdminManagedUser } from '@/types';

export const wizardSchema = workspaceAccountSchema.safeExtend({
  password: initialStaffPasswordSchema.optional(),
});

export type AccountInput = input<typeof wizardSchema>;
export type AccountValues = output<typeof wizardSchema>;

export const WIZARD_STEPS = ['Account', 'Role and permissions', 'Review'] as const;

export const MANAGER_PERMISSIONS = [
  { label: 'Notifications', options: [['canReceiveNotifications', 'Receive workspace alerts']] },
] as const;

export function buildAccountDefaultValues(adminToEdit: AdminManagedUser | null): AccountInput {
  const isManager = adminToEdit?.role === 'session_manager';
  const isSecurity = adminToEdit?.role === 'security';
  return {
    email: adminToEdit?.email ?? '',
    password: adminToEdit ? undefined : '',
    displayName: adminToEdit?.displayName ?? '',
    role: isManager ? 'session_manager' : isSecurity ? 'security' : 'admin',
    defaultCommittee: adminToEdit?.defaultCommittee ?? '',
    permissions: isManager
      ? { canReceiveNotifications: adminToEdit.permissions?.canReceiveNotifications ?? false }
      : isSecurity
        ? {}
        : adminToEdit?.permissions ?? {},
  };
}

export function getStepValidationFields(step: number, isEditing: boolean): (keyof AccountInput)[] {
  if (step === 0) {
    return isEditing ? ['email', 'displayName'] : ['email', 'displayName', 'password'];
  }
  return ['role', 'defaultCommittee'];
}

export function isDuplicateAccountEmail(
  step: number,
  isEditing: boolean,
  existingEmails: string[],
  email: string,
): boolean {
  return step === 0 && !isEditing && existingEmails.includes(email.trim().toLowerCase());
}

export async function persistWorkspaceAccess(
  values: AccountValues,
  adminToEdit: AdminManagedUser | null,
): Promise<'saved' | 'missing-password'> {
  const nextPermissions =
    values.role === 'session_manager'
      ? {
          ...workspaceAccountSchema.shape.permissions.parse({}),
          canReceiveNotifications: values.permissions.canReceiveNotifications,
        }
      : values.role === 'security'
        ? workspaceAccountSchema.shape.permissions.parse({})
        : values.permissions;
  const { password, ...account } = values;
  const access = { ...account, permissions: nextPermissions };

  if (adminToEdit) {
    await assignAccountRole({ ...access, authUid: adminToEdit.id });
    return 'saved';
  }
  if (!password) {
    return 'missing-password';
  }
  await provisionStaffAccount({ ...access, password });
  return 'saved';
}

export function formatAccessSaveError(error: unknown): string {
  return error instanceof Error ? error.message : 'Could not save workspace access. Try again.';
}

export function getWizardSubmitLabel(step: number, isSubmitting: boolean, isEditing: boolean): string {
  if (step < 2) return 'Continue';
  if (isSubmitting) return 'Saving…';
  return isEditing ? 'Save access' : 'Create account';
}

export function getWizardSavedToastTitle(isEditing: boolean): string {
  return isEditing ? 'Workspace access updated' : 'Staff account created';
}

export function getCommitteeOptions(data: string[] | undefined, committee: string | undefined): string[] {
  if (data) return data;
  return committee ? [committee] : [];
}
