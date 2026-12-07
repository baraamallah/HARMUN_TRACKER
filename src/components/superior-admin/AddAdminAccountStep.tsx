'use client';

import { Controller, type Control, type FieldErrors } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { AccountInput, AccountValues } from './add-admin-helpers';

interface AddAdminAccountStepProps {
  control: Control<AccountInput, unknown, AccountValues>;
  errors: FieldErrors<AccountInput>;
  isEditing: boolean;
}

export function AddAdminAccountStep({ control, errors, isEditing }: AddAdminAccountStepProps) {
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
