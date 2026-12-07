'use client';

import { useFormStatus } from 'react-dom';
import type { Control, FieldErrors, UseFormClearErrors, UseFormSetValue } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { AddAdminAccountStep } from './AddAdminAccountStep';
import { AddAdminReviewStep } from './AddAdminReviewStep';
import { AddAdminRoleStep } from './AddAdminRoleStep';
import {
  getWizardSubmitLabel,
  WIZARD_STEPS,
  type AccountInput,
  type AccountValues,
} from './add-admin-helpers';

export function AddAdminWizardHeader({ isEditing, step }: { isEditing: boolean; step: number }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>{isEditing ? 'Edit workspace access' : 'Create staff account'}</DialogTitle>
        <DialogDescription>
          {isEditing
            ? 'Update the role and permissions for this account.'
            : 'Choose sign-in details and a workspace role. No setup email will be sent.'}
        </DialogDescription>
      </DialogHeader>
      <ol className="grid grid-cols-3 gap-2 text-xs sm:text-sm" aria-label="Access setup steps">
        {WIZARD_STEPS.map((name, index) => {
          const active = step === index;
          return (
            <li
              key={name}
              aria-current={active ? 'step' : undefined}
              className={cn('border-b-2 pb-2', active ? 'border-primary font-semibold' : 'border-border text-muted-foreground')}
            >
              {name}
            </li>
          );
        })}
      </ol>
    </>
  );
}

interface AddAdminStepSectionProps {
  step: number;
  isEditing: boolean;
  isSubmitting: boolean;
  saveError: string;
  control: Control<AccountInput, unknown, AccountValues>;
  errors: FieldErrors<AccountInput>;
  email: string;
  role: AccountValues['role'];
  committee?: string;
  permissions: AccountInput['permissions'];
  reviewPermissions: string[];
  committees: {
    data?: string[];
    loading: boolean;
    error: string | null;
    refresh: () => void;
  };
  setValue: UseFormSetValue<AccountInput>;
  clearErrors: UseFormClearErrors<AccountInput>;
  onBackOrCancel: () => void;
}

export function AddAdminStepSection({
  step,
  isEditing,
  isSubmitting,
  saveError,
  control,
  errors,
  email,
  role,
  committee,
  permissions,
  reviewPermissions,
  committees,
  setValue,
  clearErrors,
  onBackOrCancel,
}: AddAdminStepSectionProps) {
  const busy = useFormStatus().pending || isSubmitting;
  return (
    <>
      {step === 0 && <AddAdminAccountStep control={control} errors={errors} isEditing={isEditing} />}
      {step === 1 && (
        <AddAdminRoleStep
          role={role}
          committee={committee}
          permissions={permissions}
          errors={errors}
          committees={committees}
          setValue={setValue}
          clearErrors={clearErrors}
        />
      )}
      {step === 2 && (
        <AddAdminReviewStep email={email} role={role} committee={committee} reviewPermissions={reviewPermissions} />
      )}
      {saveError && (
        <p role="alert" className="text-sm text-destructive">
          {saveError}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" disabled={busy} onClick={onBackOrCancel}>
          {step ? 'Back' : 'Cancel'}
        </Button>
        <Button type="submit" disabled={busy}>
          {getWizardSubmitLabel(step, busy, isEditing)}
        </Button>
      </DialogFooter>
    </>
  );
}
