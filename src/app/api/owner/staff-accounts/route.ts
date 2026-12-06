import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { provisionStaffAccountSchema } from '@/lib/form-schemas';

const statelessAuth = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };

function failure(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  const token = /^Bearer ([^\s]+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token) return failure('Sign in as the conference owner.', 401);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) return failure('Supabase is not configured.', 503);

  const ownerClient = createClient(url, publishableKey, {
    auth: statelessAuth,
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: identity, error: authError } = await ownerClient.auth.getUser(token);
  if (authError || !identity.user) return failure('Sign in again to create a staff account.', 401);

  const accountRole = await ownerClient.from('account_roles').select('role').eq('account_id', identity.user.id).maybeSingle();
  if (accountRole.error) return failure('Could not verify owner access. Try again.', 503);
  if (accountRole.data?.role !== 'owner') return failure('Only the conference owner can create staff accounts.', 403);

  const parsed = provisionStaffAccountSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return failure(parsed.error.issues[0]?.message ?? 'Check the account details.', 400);

  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return failure('Account creation needs a server-side Supabase secret key.', 503);

  const { email, password, displayName, role, defaultCommittee, permissions } = parsed.data;
  if (role === 'session_manager') {
    const committee = await ownerClient.from('committees').select('name').eq('name', defaultCommittee!.trim()).maybeSingle();
    if (committee.error) return failure('Could not verify the assigned committee. Try again.', 503);
    if (!committee.data) return failure('Choose a committee that exists in the conference directory.', 400);
  }

  const authAdmin = createClient(url, secret, { auth: statelessAuth }).auth.admin;
  const created = await authAdmin.createUser({ email: email.toLowerCase(), password, email_confirm: true });
  if (created.error || !created.data.user) {
    const code = created.error?.code;
    if (code === 'email_exists' || code === 'user_already_exists') {
      return failure('An account already uses this email. Use Edit access for an account in the directory.', 409);
    }
    if (code === 'weak_password') return failure('The password does not meet the project’s password requirements.', 400);
    return failure('Could not create the sign-in account. Check the Supabase Auth settings and try again.', 502);
  }

  const id = created.data.user.id;
  // Keep role assignment on the owner's session so the existing RPC enforces ownership and audits the real actor.
  const grant = await ownerClient.rpc('assign_account_role', {
    p_account_id: id,
    p_email: email,
    p_role: role,
    p_committee: role === 'session_manager' ? defaultCommittee?.trim() : null,
    p_display_name: displayName || null,
    p_permissions: role === 'session_manager' ? { canReceiveNotifications: permissions.canReceiveNotifications } : permissions,
  });
  if (grant.error) {
    // A transport failure can occur after the transaction commits. Avoid deleting an account if the outcome is unknown.
    if (grant.status >= 400 && grant.status < 500) {
      const rollback = await authAdmin.deleteUser(id);
      if (!rollback.error) return failure('Workspace access could not be assigned. The new sign-in account was rolled back.', 409);
    }
    return failure('The sign-in account was created, but access could not be confirmed. Check the account directory before retrying.', 502);
  }

  return NextResponse.json({ created: true }, { status: 201 });
}
