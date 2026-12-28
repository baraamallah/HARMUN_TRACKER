'use client';

import { Controller, useWatch, type Control, type FieldErrors } from 'react-hook-form';
import { Check, Circle } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { AccountInput, AccountValues } from './add-admin-helpers';

interface AddAdminAccountStepProps {
  control: Control<AccountInput, unknown, AccountValues>;
  errors: FieldErrors<AccountInput>;
  isEditing: boolean;
}

const PASSWORD_RULES = [
  { id: 'length', label: 'At least 12 characters', required: true, test: (v: string) => v.length >= 12 },
  { id: 'case', label: 'Upper & lowercase letters', required: false, test: (v: string) => /[a-z]/.test(v) && /[A-Z]/.test(v) },
  { id: 'numOrSym', label: 'Number or symbol', required: false, test: (v: string) => /[\d\W_]/.test(v) },
] as const;

export function AddAdminAccountStep({ control, errors, isEditing }: AddAdminAccountStepProps) {
  const passwordValue = useWatch({ control, name: 'password' }) ?? '';
  const showChecklist = !isEditing && (passwordValue.length > 0 || Boolean(errors.password));

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="access-email">Account email</Label>
        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <Input
              id="access-email"
              type="email"
              autoComplete="off"
              readOnly={isEditing}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'access-email-error' : undefined}
              name={field.name}
              ref={field.ref}
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={() => {
                field.onChange((field.value ?? '').trim());
                field.onBlur();
              }}
            />
          )}
        />
        {errors.email && (
          <p id="access-email-error" className="text-sm text-destructive">
            {errors.email.message}
          </p>
        )}
      </div>

      {!isEditing && (
        <div className="space-y-2">
          <Label htmlFor="access-password">Initial password</Label>
          <Controller
            control={control}
            name="password"
            render={({ field }) => (
              <Input
                id="access-password"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby="access-password-help"
                name={field.name}
                ref={field.ref}
                value={field.value ?? ''}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
            )}
          />
          <p
            id="access-password-help"
            className={errors.password ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}
          >
            {errors.password?.message ?? 'Use at least 12 characters.'}
          </p>

          {showChecklist && (
            <ul
              aria-live="polite"
              className="space-y-1.5 rounded-lg border bg-muted/35 p-2.5 text-xs animate-content-fade"
            >
              {PASSWORD_RULES.map((rule) => {
                const met = rule.test(passwordValue);
                return (
                  <li
                    key={rule.id}
                    className={cn(
                      'flex items-center gap-2 transition-colors duration-200',
                      met
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : rule.required && errors.password
                          ? 'text-destructive'
                          : 'text-muted-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-4 shrink-0 items-center justify-center rounded-full transition-transform duration-200',
                        met ? 'scale-100 bg-emerald-500/15' : 'scale-90',
                      )}
                      aria-hidden="true"
                    >
                      {met ? <Check className="size-3" /> : <Circle className="size-2.5 opacity-60" />}
                    </span>
                    <span>
                      {rule.label}
                      {!rule.required && <span className="ml-1 opacity-65">(recommended)</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="access-name">Display name (optional)</Label>
        <Controller
          control={control}
          name="displayName"
          render={({ field }) => (
            <Input
              id="access-name"
              autoComplete="off"
              maxLength={100}
              name={field.name}
              ref={field.ref}
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
        {errors.displayName && (
          <p role="alert" className="text-sm text-destructive">
            {errors.displayName.message}
          </p>
        )}
      </div>
    </div>
  );
}
