'use client';

import { useEffect, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { input, output } from 'zod';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLiveData } from '@/hooks/use-live-data';
import { useToast } from '@/hooks/use-toast';
import { assignAccountRole, provisionStaffAccount } from '@/lib/accounts';
import { getSystemCommittees } from '@/lib/actions';
import { enabledPermissionLabels, permissionGroups, roleLabels } from '@/lib/admin-access';
import { initialStaffPasswordSchema, workspaceAccountSchema } from '@/lib/form-schemas';
import { cn } from '@/lib/utils';
import type { AdminManagedUser } from '@/types';

const wizardSchema = workspaceAccountSchema.safeExtend({ password: initialStaffPasswordSchema.optional() });
type AccountInput = input<typeof wizardSchema>;
type AccountValues = output<typeof wizardSchema>;

const steps = ['Account', 'Role and permissions', 'Review'] as const;
const managerPermissions = [{ label: 'Notifications', options: [['canReceiveNotifications', 'Receive workspace alerts']] }] as const;

interface AddAdminDialogProps {
  adminToEdit: AdminManagedUser | null;
  existingEmails: string[];
  onClose: () => void;
  onSaved: () => void;
  onCloseAutoFocus: (event: Event) => void;
}

export function AddAdminDialog({ adminToEdit, existingEmails, onClose, onSaved, onCloseAutoFocus }: AddAdminDialogProps) {
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(true);
  const [saveError, setSaveError] = useState('');
  const saving = useRef(false);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const { toast } = useToast();
  const form = useForm<AccountInput, unknown, AccountValues>({
    resolver: zodResolver(wizardSchema),
    defaultValues: {
      email: adminToEdit?.email ?? '',
      password: adminToEdit ? undefined : '',
      displayName: adminToEdit?.displayName ?? '',
      role: adminToEdit?.role === 'session_manager' ? 'session_manager' : 'admin',
      defaultCommittee: adminToEdit?.defaultCommittee ?? '',
      permissions: adminToEdit?.role === 'session_manager'
        ? { canReceiveNotifications: adminToEdit.permissions?.canReceiveNotifications ?? false }
        : adminToEdit?.permissions ?? {},
    },
  });
  const { formState: { errors, isSubmitting }, register, setValue, watch } = form;
  const role = watch('role') ?? 'admin';
  const committee = watch('defaultCommittee');
  const permissions = watch('permissions');
  const isManager = role === 'session_manager';
  const committees = useLiveData(getSystemCommittees, 'workspace', isManager && step === 1);
  const reviewPermissions = enabledPermissionLabels({
    role, permissions: workspaceAccountSchema.shape.permissions.parse(permissions),
  });

  useEffect(() => {
    if (step > 0) stepHeading.current?.focus();
  }, [step]);

  function close() {
    if (!saving.current) setOpen(false);
  }

  async function save(values: AccountValues) {
    if (saving.current) return;
    saving.current = true;
    setSaveError('');
    try {
      const nextPermissions = values.role === 'session_manager'
        ? { ...workspaceAccountSchema.shape.permissions.parse({}), canReceiveNotifications: values.permissions.canReceiveNotifications }
        : values.permissions;
      const { password, ...account } = values;
      const access = { ...account, permissions: nextPermissions };
      if (adminToEdit) {
        await assignAccountRole({ ...access, authUid: adminToEdit.id });
      } else if (password) {
        await provisionStaffAccount({ ...access, password });
      } else {
        setStep(0);
        form.setError('password', { message: 'Enter an initial password.' });
        return;
      }
      onSaved();
      setOpen(false);
      toast({ title: adminToEdit ? 'Workspace access updated' : 'Staff account created', description: values.email });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save workspace access. Try again.');
    } finally {
      saving.current = false;
    }
  }

  async function advance() {
    const fields = step === 0 ? ['email', 'displayName', ...(adminToEdit ? [] : ['password'] as const)] as const : ['role', 'defaultCommittee'] as const;
    const valid = await form.trigger([...fields], { shouldFocus: true });
    if (!valid) return;
    if (step === 0 && !adminToEdit && existingEmails.includes(form.getValues('email').trim().toLowerCase())) {
      form.setError('email', { message: 'This account already has workspace access. Open Edit access in the account directory.' }, { shouldFocus: true });
      return;
    }
    setSaveError('');
    setStep(step + 1);
  }

  return <Dialog open={open} onOpenChange={value => { if (!value) close(); }}>
    <DialogContent className="max-w-2xl" onCloseAutoFocus={event => { onCloseAutoFocus(event); onClose(); }}>
      <DialogHeader>
        <DialogTitle>{adminToEdit ? 'Edit workspace access' : 'Create staff account'}</DialogTitle>
        <DialogDescription>{adminToEdit ? 'Update the role and permissions for this account.' : 'Choose sign-in details and a workspace role. No setup email will be sent.'}</DialogDescription>
      </DialogHeader>
      <ol className="grid grid-cols-3 gap-2 text-xs sm:text-sm" aria-label="Access setup steps">
        {steps.map((name, index) => <li key={name} aria-current={step === index ? 'step' : undefined}
          className={cn('border-b-2 pb-2', step === index ? 'border-primary font-semibold' : 'border-border text-muted-foreground')}>{name}</li>)}
      </ol>
      <form noValidate className="space-y-5" onSubmit={event => {
        event.preventDefault();
        if (step < 2) void advance();
        else void form.handleSubmit(save)(event);
      }}>
        <h3 ref={stepHeading} tabIndex={-1} className="text-base font-semibold outline-none">{steps[step]}</h3>
        {step === 0 && <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="access-email">Account email</Label>
            <Input id="access-email" type="email" autoComplete="off" readOnly={Boolean(adminToEdit)}
              aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'access-email-error' : undefined}
              {...register('email', { setValueAs: (value: string) => value.trim() })} />
            {errors.email && <p id="access-email-error" className="text-sm text-destructive">{errors.email.message}</p>}
          </div>
          {!adminToEdit && <div className="space-y-2">
            <Label htmlFor="access-password">Initial password</Label>
            <Input id="access-password" type="password" autoComplete="new-password"
              aria-invalid={Boolean(errors.password)} aria-describedby="access-password-help" {...register('password')} />
            <p id="access-password-help" className={errors.password ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>
              {errors.password?.message ?? 'Use at least 12 characters.'}
            </p>
          </div>}
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="access-name">Display name (optional)</Label>
            <Input id="access-name" autoComplete="off" maxLength={100} {...register('displayName')} />
            {errors.displayName && <p role="alert" className="text-sm text-destructive">{errors.displayName.message}</p>}
          </div>
        </div>}
        {step === 1 && <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="access-role">Workspace role</Label>
            <Select value={role} onValueChange={value => { setValue('role', value as AccountValues['role']); form.clearErrors('defaultCommittee'); }}>
              <SelectTrigger id="access-role"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">{roleLabels.admin}</SelectItem>
                <SelectItem value="session_manager">{roleLabels.session_manager}</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">{isManager ? 'Manage attendance and check-in for one assigned committee.' : 'View attendance and staff records. Choose additional permissions below.'}</p>
          </div>
          {isManager && <div className="space-y-2">
            <Label htmlFor="access-committee">Assigned committee</Label>
            <Select value={committee ?? ''} onValueChange={value => { setValue('defaultCommittee', value); form.clearErrors('defaultCommittee'); }}>
              <SelectTrigger id="access-committee" aria-invalid={Boolean(errors.defaultCommittee)}><SelectValue placeholder="Choose a committee" /></SelectTrigger>
              <SelectContent>
                {(committees.data ?? (committee ? [committee] : [])).map(name => <SelectItem key={name} value={name}>{name}</SelectItem>)}
              </SelectContent>
            </Select>
            {committees.loading && <p role="status" className="text-sm text-muted-foreground">Loading committees?</p>}
            {committees.error && <Button size="sm" type="button" variant="outline" onClick={committees.refresh}>Retry committee list</Button>}
            {committees.data?.length === 0 && <p className="text-sm text-muted-foreground">Add a committee in Administration before assigning this role.</p>}
            {errors.defaultCommittee && <p role="alert" className="text-sm text-destructive">{errors.defaultCommittee.message}</p>}
          </div>}
          <div className="grid gap-3 sm:grid-cols-2">
            {(isManager ? managerPermissions : permissionGroups).map(group => <fieldset className="space-y-2 rounded-lg border px-3 pb-3" key={group.label}>
              <legend className="px-1 text-sm font-medium">{group.label}</legend>
              {group.options.map(([key, label]) => <div key={key} className="flex min-h-8 items-center gap-2">
                <Checkbox id={`grant-${key}`} checked={permissions?.[key] ?? false}
                  onCheckedChange={value => setValue(`permissions.${key}`, value === true)} />
                <Label className="leading-snug" htmlFor={`grant-${key}`}>{label}</Label>
              </div>)}
            </fieldset>)}
          </div>
        </div>}
        {step === 2 && <div className="space-y-4 rounded-lg border bg-muted/40 p-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Account</dt><dd className="break-words font-medium">{watch('email')}</dd></div>
            <div><dt className="text-muted-foreground">Role</dt><dd className="font-medium">{roleLabels[role]}</dd></div>
            {isManager && <div><dt className="text-muted-foreground">Committee</dt><dd className="break-words font-medium">{committee}</dd></div>}
          </dl>
          <div className="text-sm">
            <p className="font-medium">Additional permissions</p>
            {reviewPermissions.length ? <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">{reviewPermissions.map(permission => <li key={permission}>{permission}</li>)}</ul>
              : <p className="mt-1 text-muted-foreground">None. The account will have the standard access for its role.</p>}
          </div>
        </div>}
        {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={isSubmitting} onClick={() => { if (step) setStep(step - 1); else close(); }}>{step ? 'Back' : 'Cancel'}</Button>
          <Button type="submit" disabled={isSubmitting}>{step < 2 ? 'Continue' : isSubmitting ? 'Saving…' : adminToEdit ? 'Save access' : 'Create account'}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
