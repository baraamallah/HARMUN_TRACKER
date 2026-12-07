'use client';

import * as React from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { redirect, usePathname } from 'next/navigation';
import { TopNavbar } from './TopNavbar';
import { Footer } from './Footer';
import { useAuth } from '@/hooks/use-auth';
import { supabaseConfigured } from '@/lib/supabase';
import type { UserRole } from '@/types';

const MANAGER_ALLOWED_PATHS = new Set(['/in-session', '/checkin', '/superior-admin/profile']);

function getRedirectTarget(
  pathname: string,
  loggedInUser: unknown,
  userAppRole: UserRole | null,
  authSessionLoading: boolean,
): string | null {
  if (!supabaseConfigured || authSessionLoading) return null;
  if (!loggedInUser) {
    const search = typeof window !== 'undefined' ? window.location.search : '';
    return '/auth/login?redirect=' + encodeURIComponent(pathname + search);
  }
  if (userAppRole === 'session_manager' && !MANAGER_ALLOWED_PATHS.has(pathname)) {
    return '/in-session';
  }
  return null;
}

function WorkspaceLoadingScreen() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4" role="status">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <p className="text-sm text-muted-foreground">Opening your workspace…</p>
    </div>
  );
}

function WorkspaceAccessRequired({
  hasAccount,
  authError,
  onRetry,
}: {
  hasAccount: boolean;
  authError: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="workspace-panel space-y-3">
      <h1 className="page-title">{hasAccount ? 'Workspace access required' : 'Set up your workspace'}</h1>
      <p className="text-sm text-muted-foreground">
        {authError ?? 'Ask the conference owner to assign a role to your account.'}
      </p>
      {hasAccount && authError && (
        <button type="button" className="text-sm font-medium text-primary underline" onClick={onRetry}>
          Retry
        </button>
      )}
      <Link className="block text-sm font-medium text-primary underline" href="/public">
        Public Sheets
      </Link>
    </div>
  );
}

export function AppLayoutClientShell({ children }: { children: React.ReactNode }) {
  const { authSessionLoading, userAppRole, loggedInUser, authError, refreshAuth } = useAuth();
  const pathname = usePathname();
  const redirectTarget = getRedirectTarget(pathname, loggedInUser, userAppRole, authSessionLoading);

  if (redirectTarget) {
    redirect(redirectTarget);
  }

  if (authSessionLoading) {
    return <WorkspaceLoadingScreen />;
  }

  const accessRequired = !loggedInUser || userAppRole === 'user';

  return (
    <div className="app-frame">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <TopNavbar />
      <div className="app-body flex min-w-0 flex-col">
        <main id="main-content" tabIndex={-1} className="app-workspace flex-1 outline-none">
          {accessRequired ? (
            <WorkspaceAccessRequired
              hasAccount={Boolean(loggedInUser)}
              authError={authError}
              onRetry={refreshAuth}
            />
          ) : (
            children
          )}
        </main>
        {!accessRequired && <Footer />}
      </div>
    </div>
  );
}
