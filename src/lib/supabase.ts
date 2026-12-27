import { createBrowserClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const supabaseConfigured = Boolean(supabaseUrl && supabaseKey);

let browserClient: SupabaseClient | undefined;
let publicClient: SupabaseClient | undefined;

function configuration() {
  if (!supabaseUrl || !supabaseKey) throw new Error('Set the Supabase URL and publishable key in .env.local.');
  return [supabaseUrl, supabaseKey] as const;
}

export function getSupabase() {
  const cookieDomain = process.env.NEXT_PUBLIC_AUTH_COOKIE_DOMAIN?.trim() || undefined;
  return browserClient ??= createBrowserClient(...configuration(), {
    cookieOptions: {
      secure: typeof window !== 'undefined' && window.location.protocol === 'https:',
      ...(cookieDomain ? { domain: cookieDomain } : {}),
    },
  });
}

export function getPublicSupabase() {
  return publicClient ??= createClient(...configuration(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'harmun-public' },
  });
}

export function requireData<T>(result: { data: T; error: { message: string; code?: string } | null }): T {
  if (result.error) throw Object.assign(new Error(result.error.message), { code: result.error.code });
  return result.data;
}
