'use client';

import type { FieldErrors, UseFormClearErrors, UseFormSetValue } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { permissionGroups, roleLabels } from '@/lib/admin-access';
import { getCommitteeOptions, MANAGER_PERMISSIONS, type AccountInput, type AccountValues } from './add-admin-helpers';

interface CommitteesFeed {
  data?: string[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

interface AddAdminRoleStepProps {
  role: AccountValues['role'];
  committee: string | undefined;
  permissions: AccountInput['permissions'];
  errors: FieldErrors<AccountInput>;
  committees: CommitteesFeed;
  setValue: UseFormSetValue<AccountInput>;
  clearErrors: UseFormClearErrors<AccountInput>;
}

export function AddAdminRoleStep({
  role,
  committee,
  permissions,
  errors,
  committees,
  setValue,
  clearErrors,
}: AddAdminRoleStepProps) {
  const isManager = role === 'session_manager';
  const isSecurity = role === 'security';
  const committeeOptions = getCommitteeOptions(committees.data, committee);
  const groups = isManager ? MANAGER_PERMISSIONS : isSecurity ? [] : permissionGroups;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="access-role">Workspace role</Label>
        <Select
          value={role}
          onValueChange={(value) => {
            setValue('role', value as AccountValues['role']);
            clearErrors('defaultCommittee');
          }}
        >
          <SelectTrigger id="access-role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="admin">{roleLabels.admin}</SelectItem>
            <SelectItem value="session_manager">{roleLabels.session_manager}</SelectItem>
            <SelectItem value="security">{roleLabels.security}</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground">
          {isManager
            ? 'Manage attendance, check-in, and the Chair Console for one assigned committee.'
            : isSecurity
              ? 'Scan delegate and staff QR codes and record check-in only.'
              : 'View attendance and staff records. Choose additional permissions below.'}
        </p>
      </div>

      {isManager && (
        <div className="space-y-2">
          <Label htmlFor="access-committee">Assigned committee</Label>
          <Select
            value={committee ?? ''}
            onValueChange={(value) => {
              setValue('defaultCommittee', value);
              clearErrors('defaultCommittee');
            }}
          >
            <SelectTrigger id="access-committee" aria-invalid={Boolean(errors.defaultCommittee)}>
              <SelectValue placeholder="Choose a committee" />
            </SelectTrigger>
            <SelectContent>
              {committeeOptions.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {committees.loading && (
            <p role="status" className="text-sm text-muted-foreground">
              Loading committees…
            </p>
          )}
          {committees.error && (
            <Button size="sm" type="button" variant="outline" onClick={committees.refresh}>
              Retry committee list
            </Button>
          )}
          {committees.data?.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Add a committee in Administration before assigning this role.
            </p>
          )}
          {errors.defaultCommittee && (
            <p role="alert" className="text-sm text-destructive">
              {errors.defaultCommittee.message}
            </p>
          )}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {groups.map((group) => (
          <fieldset className="space-y-2 rounded-lg border px-3 pb-3" key={group.label}>
            <legend className="px-1 text-sm font-medium">{group.label}</legend>
            {group.options.map(([key, label]) => (
              <div key={key} className="flex min-h-8 items-center gap-2">
                <Checkbox
                  id={`grant-${key}`}
                  checked={permissions?.[key] ?? false}
                  onCheckedChange={(value) => setValue(`permissions.${key}`, value === true)}
                />
                <Label className="leading-snug" htmlFor={`grant-${key}`}>
                  {label}
                </Label>
              </div>
            ))}
          </fieldset>
        ))}
      </div>
    </div>
  );
}
