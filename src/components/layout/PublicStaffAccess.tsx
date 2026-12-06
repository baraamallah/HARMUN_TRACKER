'use client';

import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useAuth } from '@/hooks/use-auth';

export function PublicStaffAccess() {
  const { loggedInUser, adminUser, userAppRole, authSessionLoading } = useAuth();
  if (!loggedInUser) {
    if (authSessionLoading) return <span className="size-9" aria-hidden="true" />;
    return <Link href="/auth/login" className="text-sm font-medium text-primary hover:underline">Staff sign-in</Link>;
  }

  const name = adminUser?.displayName || loggedInUser.email || 'Staff';
  return <Link href={userAppRole === 'session_manager' ? '/in-session' : '/'} aria-label={`Open staff workspace for ${name}`}
    className="rounded-full focus-visible:outline-2 focus-visible:outline-ring">
    <Avatar className="size-9 border border-border">
      <AvatarImage src={adminUser?.imageUrl ?? undefined} alt="" />
      <AvatarFallback className="text-xs font-semibold">{name.trim().slice(0, 2).toUpperCase() || 'ST'}</AvatarFallback>
    </Avatar>
  </Link>;
}
