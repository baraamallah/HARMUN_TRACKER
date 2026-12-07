import { getSupabase, requireData } from '@/lib/supabase';
import { logUserAction } from '@/lib/logging';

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
