'use client';

import { roleLabels } from '@/lib/admin-access';
import type { AccountValues } from './add-admin-helpers';

interface AddAdminReviewStepProps {
  email: string;
  role: AccountValues['role'];
  committee?: string;
  reviewPermissions: string[];
}

export function AddAdminReviewStep({ email, role, committee, reviewPermissions }: AddAdminReviewStepProps) {
  const isManager = role === 'session_manager';

  return (
    <div className="space-y-4 rounded-lg border bg-muted/40 p-4">
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Account</dt>
          <dd className="break-words font-medium">{email}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Role</dt>
          <dd className="font-medium">{roleLabels[role]}</dd>
        </div>
        {isManager && (
          <div>
            <dt className="text-muted-foreground">Committee</dt>
            <dd className="break-words font-medium">{committee}</dd>
          </div>
        )}
      </dl>
      <div className="text-sm">
        <p className="font-medium">Additional permissions</p>
        {reviewPermissions.length ? (
          <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
            {reviewPermissions.map((permission) => (
              <li key={permission}>{permission}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-muted-foreground">None. The account will have the standard access for its role.</p>
        )}
      </div>
    </div>
  );
}
