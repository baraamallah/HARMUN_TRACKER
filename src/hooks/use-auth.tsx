'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { getAccount } from '@/lib/accounts';
import { getSupabase, requireData, supabaseConfigured } from '@/lib/supabase';
import { logUserAction } from '@/lib/logging';
import type { AdminManagedUser, UserRole } from '@/types';
import { useLiveData } from './use-live-data';

interface AuthContextType {
  loggedInUser: User | null;
  userAppRole: UserRole | null;
  adminUser: AdminManagedUser | null;
  authSessionLoading: boolean;
  authError: string | null;
  permissions: AdminManagedUser['permissions'];
  refreshAuth: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export async function signIn(email: string, password: string) {
  const { data, error } = await getSupabase().auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  if (!data.session) throw new Error('Sign-in did not create a session. Try again.');
  void logUserAction('login', 'authentication');
}

export async function signOut() {
  await Promise.race([logUserAction('logout', 'authentication'), new Promise(resolve => setTimeout(resolve, 350))]);
  requireData({ data: null, error: (await getSupabase().auth.signOut({ scope: 'local' })).error });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(supabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(supabaseConfigured ? null : 'Configure Supabase in .env.local to sign in.');

  useEffect(() => {
    if (!supabaseConfigured) return;
    try {
      const { data: { subscription } } = getSupabase().auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        setInitializing(false);
      });
      return () => subscription.unsubscribe();
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Could not initialize sign-in.');
      setInitializing(false);
    }
  }, []);

  const id = user?.id;
  const loadAccount = useCallback(async (signal: AbortSignal) => ({ id, account: id ? await getAccount(id, signal) : null }), [id]);
  const live = useLiveData(loadAccount, 'workspace', Boolean(id));
  const snapshot = live.data && live.data.id === id ? live.data : undefined;
  const account = snapshot?.account ?? null;
  const value = useMemo<AuthContextType>(() => ({
    loggedInUser: user,
    userAppRole: user ? account?.role ?? 'user' : null,
    adminUser: account,
    authSessionLoading: initializing || Boolean(user && !snapshot && (live.loading || !live.error)),
    authError: authError ?? (user && !snapshot ? live.error : null),
    permissions: account?.permissions,
    refreshAuth: live.refresh,
  }), [account, authError, initializing, live.error, live.loading, live.refresh, snapshot, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider.');
  return context;
}
