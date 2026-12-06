'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Search, UserPlus } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/Workspace';
import { AddAdminDialog } from '@/components/superior-admin/AddAdminDialog';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/use-auth';
import { useLiveData } from '@/hooks/use-live-data';
import { useToast } from '@/hooks/use-toast';
import { getManagedAccounts, revokeAccountRole } from '@/lib/accounts';
import { enabledPermissionLabels, roleLabels } from '@/lib/admin-access';
import { matchesSearch } from '@/lib/dashboard-filters';
import type { AdminManagedUser } from '@/types';

export default function AdminManagementPage() {
  const { authSessionLoading, userAppRole, loggedInUser } = useAuth();
  if (authSessionLoading) return <p role="status" className="text-sm text-muted-foreground">Checking workspace access?</p>;
  if (userAppRole !== 'owner') return <PageHeader title="Owner access required" description="Only the conference owner can manage administrator access." />;
  return <AccountManagement key={loggedInUser?.id} />;
}

function AccountManagement() {
  const accounts = useLiveData(getManagedAccounts, 'workspace');
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');
  const [editor, setEditor] = useState<{ account: AdminManagedUser | null }>();
  const [revoking, setRevoking] = useState<AdminManagedUser>();
  const [revokeError, setRevokeError] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const action = useRef<HTMLElement | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  const visible = (accounts.data ?? []).filter(account => (role === 'all' || role === account.role) &&
    matchesSearch([account.displayName ?? undefined, account.email, account.defaultCommittee ?? undefined, account.id], query));

  function restoreFocus(event: Event) {
    event.preventDefault();
    if (action.current?.isConnected) action.current.focus();
    else addButton.current?.focus();
  }

  async function revoke() {
    if (!revoking || pending.current) return;
    pending.current = true;
    setBusy(true);
    setRevokeError('');
    try {
      await revokeAccountRole(revoking.id);
      action.current = null;
      setRevoking(undefined);
      accounts.refresh();
      toast({ title: 'Workspace access revoked', description: revoking.email });
    } catch (error) {
      setRevokeError(error instanceof Error ? error.message : 'Could not revoke access. Try again.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <div className="space-y-5">
    <Link href="/superior-admin" className="inline-flex text-sm font-medium text-muted-foreground hover:text-primary hover:underline">? Administration</Link>
    <PageHeader title="Administrator access" description="Create staff accounts, review permissions, and revoke access.">
      <Button ref={addButton} onClick={event => { action.current = event.currentTarget; setEditor({ account: null }); }}>
        <UserPlus aria-hidden="true" /> Create account
      </Button>
    </PageHeader>

    <section aria-labelledby="account-directory" className="overflow-hidden rounded-xl border bg-card">
      <div className="space-y-3 border-b p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="account-directory" className="text-base font-semibold">Account directory</h2>
          {accounts.data && <p className="text-sm tabular-nums text-muted-foreground">{visible.length} of {accounts.data.length} accounts</p>}
        </div>
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden="true" />
            <Input type="search" aria-label="Search administrator accounts" placeholder="Search by name, email, or committee" className="pl-9" value={query}
              onChange={event => setQuery(event.target.value)} />
          </div>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger aria-label="Filter by role"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              <SelectItem value="admin">Administrators</SelectItem>
              <SelectItem value="session_manager">Session managers</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      {accounts.error && <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <p role="alert" className="text-sm text-muted-foreground">{accounts.data ? 'Account updates interrupted.' : 'Could not load administrator accounts.'}</p>
        <Button size="sm" variant="outline" onClick={accounts.refresh}>Retry</Button>
      </div>}
      {accounts.loading && <p role="status" className="p-6 text-center text-sm text-muted-foreground">Loading accounts?</p>}
      {accounts.data && !visible.length && <p className="p-8 text-center text-sm text-muted-foreground">
        {accounts.data.length ? 'No accounts match these filters.' : 'No administrator or session manager access has been assigned.'}
      </p>}
      <ul className="divide-y">
        {visible.map(account => {
          const permissions = enabledPermissionLabels(account);
          const roleName = account.role === 'session_manager' ? roleLabels.session_manager : roleLabels.admin;
          return <li key={account.id} className="grid gap-3 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-start">
            <div className="min-w-0">
              <p className="break-words text-sm font-semibold">{account.displayName || account.email}</p>
              {account.displayName && <p className="mt-1 break-words text-sm text-muted-foreground">{account.email}</p>}
            </div>
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-medium">{roleName}</p>
              {account.defaultCommittee && <p className="break-words text-sm text-muted-foreground">{account.defaultCommittee}</p>}
              {permissions.length > 0 && <details className="text-sm text-muted-foreground">
                <summary className="cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-ring">{permissions.length} additional {permissions.length === 1 ? 'permission' : 'permissions'}</summary>
                <ul className="mt-1 list-disc space-y-1 pl-5">{permissions.map(permission => <li key={permission}>{permission}</li>)}</ul>
              </details>}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" aria-label={`Edit access for ${account.email}`} onClick={event => {
                action.current = event.currentTarget;
                setEditor({ account });
              }}>Edit access</Button>
              <Button size="sm" variant="ghost" className="text-destructive dark:text-red-300" aria-label={`Revoke access for ${account.email}`} onClick={event => {
                action.current = event.currentTarget;
                setRevokeError('');
                setRevoking(account);
              }}>Revoke</Button>
            </div>
          </li>;
        })}
      </ul>
    </section>

    {editor && <AddAdminDialog adminToEdit={editor.account} existingEmails={(accounts.data ?? []).map(account => account.email.toLowerCase())}
      onClose={() => setEditor(undefined)} onSaved={accounts.refresh} onCloseAutoFocus={restoreFocus} />}
    <AlertDialog open={Boolean(revoking)} onOpenChange={open => { if (!open && !pending.current) setRevoking(undefined); }}>
      <AlertDialogContent onCloseAutoFocus={restoreFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>Revoke workspace access?</AlertDialogTitle>
          <AlertDialogDescription>{revoking?.email} will lose their assigned workspace role. Their Supabase sign-in account will still exist.</AlertDialogDescription>
        </AlertDialogHeader>
        {revokeError && <p role="alert" className="text-sm text-destructive">{revokeError}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <Button variant="destructive" onClick={revoke} disabled={busy}>{busy ? 'Revoking?' : 'Revoke access'}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}
