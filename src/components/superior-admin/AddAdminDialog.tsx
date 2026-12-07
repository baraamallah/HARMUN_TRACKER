'use client';

import { useEffect, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useLiveData } from '@/hooks/use-live-data';
import { useToast } from '@/hooks/use-toast';
import { getSystemCommittees } from '@/lib/actions';
import { enabledPermissionLabels } from '@/lib/admin-access';
import { workspaceAccountSchema } from '@/lib/form-schemas';
import type { AdminManagedUser } from '@/types';
import { AddAdminStepSection, AddAdminWizardHeader } from './AddAdminWizardChrome';
import {
  buildAccountDefaultValues,
  formatAccessSaveError,
  getStepValidationFields,
  getWizardSavedToastTitle,
  isDuplicateAccountEmail,
  persistWorkspaceAccess,
  WIZARD_STEPS,
  wizardSchema,
  type AccountInput,
  type AccountValues,
} from './add-admin-helpers';

interface AddAdminDialogProps {
  adminToEdit: AdminManagedUser | null;
  existingEmails: string[];
  onClose: () => void;
  onSaved: () => void;
  onCloseAutoFocus: (event: Event) => void;
}

export function AddAdminDialog({
  adminToEdit,
  existingEmails,
  onClose,
  onSaved,
  onCloseAutoFocus,
}: AddAdminDialogProps) {
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(true);
  const [saveError, setSaveError] = useState('');
  const saving = useRef(false);
  const actionRunning = useRef(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const { toast } = useToast();
  const isEditing = Boolean(adminToEdit);

  const form = useForm<AccountInput, unknown, AccountValues>({
    resolver: zodResolver(wizardSchema),
    defaultValues: buildAccountDefaultValues(adminToEdit),
  });
  const {
    control,
    formState: { errors, isSubmitting },
    setValue,
    clearErrors,
    watch,
  } = form;

  const role = watch('role') ?? 'admin';
  const committee = watch('defaultCommittee');
  const permissions = watch('permissions');
  const committees = useLiveData(getSystemCommittees, 'workspace', role === 'session_manager' && step === 1);
  const reviewPermissions = enabledPermissionLabels({
    role,
    permissions: workspaceAccountSchema.shape.permissions.parse(permissions),
  });

  useEffect(() => {
    if (step > 0) stepHeading.current?.focus();
  }, [step]);

  function close() {
    if (!actionRunning.current) setOpen(false);
  }

  async function save(values: AccountValues) {
    if (saving.current) return;
    saving.current = true;
    setSaveError('');
    try {
      const outcome = await persistWorkspaceAccess(values, adminToEdit);
      if (outcome === 'missing-password') {
        setStep(0);
        form.setError('password', { message: 'Enter an initial password.' });
        return;
      }
      onSaved();
      setOpen(false);
      toast({ title: getWizardSavedToastTitle(isEditing), description: values.email });
    } catch (error) {
      setSaveError(formatAccessSaveError(error));
    } finally {
      saving.current = false;
    }
  }

  async function advance() {
    const valid = await form.trigger(getStepValidationFields(step, isEditing), { shouldFocus: true });
    if (!valid) return;
    if (isDuplicateAccountEmail(step, isEditing, existingEmails, form.getValues('email'))) {
      form.setError(
        'email',
        { message: 'This account already has workspace access. Open Edit access in the account directory.' },
        { shouldFocus: true },
      );
      return;
    }
    setSaveError('');
    setStep(step + 1);
  }

  async function handleFormAction() {
    if (actionRunning.current) return;
    actionRunning.current = true;
    try {
      if (step < 2) await advance();
      else await form.handleSubmit(save)();
    } finally {
      actionRunning.current = false;
    }
  }

  function handleBackOrCancel() {
    if (actionRunning.current) return;
    if (step > 0) setStep(step - 1);
    else close();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) close();
      }}
    >
      <DialogContent
        className="max-w-2xl"
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus(event);
          onClose();
        }}
      >
        <AddAdminWizardHeader isEditing={isEditing} step={step} />
        <form noValidate className="space-y-5" action={handleFormAction}>
          <h3 ref={stepHeading} tabIndex={-1} className="text-base font-semibold outline-none">
            {WIZARD_STEPS[step]}
          </h3>
          <AddAdminStepSection
            step={step}
            isEditing={isEditing}
            isSubmitting={isSubmitting}
            saveError={saveError}
            control={control}
            errors={errors}
            email={watch('email')}
            role={role}
            committee={committee}
            permissions={permissions}
            reviewPermissions={reviewPermissions}
            committees={committees}
            setValue={setValue}
            clearErrors={clearErrors}
            onBackOrCancel={handleBackOrCancel}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}
