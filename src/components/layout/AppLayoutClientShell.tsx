'use client';
import * as React from 'react';
import { TopNavbar } from './TopNavbar';
import { Footer } from './Footer';
import { useAuth } from '@/hooks/use-auth';
import Link from 'next/link';
import { supabaseConfigured } from '@/lib/supabase';
import { Loader2 } from 'lucide-react';
import { useRouter, usePathname } from 'next/navigation';

export function AppLayoutClientShell({ children }: { children: React.ReactNode }) {
  const { authSessionLoading, userAppRole, loggedInUser, authError, refreshAuth } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const managerAllowed = pathname === '/in-session' || pathname === '/checkin' || pathname === '/superior-admin/profile';
  const redirecting = supabaseConfigured && !authSessionLoading && (!loggedInUser || (userAppRole === 'session_manager' && !managerAllowed));
  React.useEffect(() => {
    if (!redirecting) return;
    if (!loggedInUser) router.replace('/auth/login?redirect=' + encodeURIComponent(pathname + window.location.search));
    else router.replace('/in-session');
  }, [redirecting, loggedInUser, pathname, router]);
  if (authSessionLoading || redirecting) return <div className="flex min-h-screen flex-col items-center justify-center gap-4" role="status"><Loader2 className="h-8 w-8 animate-spin text-primary" /><p className="text-sm text-muted-foreground">Opening your workspace…</p></div>;
  const accessRequired = !loggedInUser || userAppRole === 'user';
  return <div className="app-frame">
    <a className="skip-link" href="#main-content">Skip to main content</a>
    <TopNavbar />
    <div className="app-body flex min-w-0 flex-col">
      <main id="main-content" tabIndex={-1} className="app-workspace flex-1 outline-none">
        {accessRequired ? (
          <div className="workspace-panel space-y-3">
            <h1 className="page-title">{loggedInUser ? 'Workspace access required' : 'Set up your workspace'}</h1>
            <p className="text-sm text-muted-foreground">{authError ?? 'Ask the conference owner to assign a role to your account.'}</p>
            {loggedInUser && authError && <button className="text-sm font-medium text-primary underline" onClick={refreshAuth}>Retry</button>}
            <Link className="block text-sm font-medium text-primary underline" href="/public">Public Sheets</Link>
          </div>
        ) : children}
      </main>
      {!accessRequired && <Footer />}
    </div>
  </div>;
}
